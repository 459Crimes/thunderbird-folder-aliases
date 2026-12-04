const { ExtensionCommon } = ChromeUtils.importESModule(
  "resource://gre/modules/ExtensionCommon.sys.mjs"
);
const { MailServices } = ChromeUtils.importESModule(
  "resource:///modules/MailServices.sys.mjs"
);
const { ExtensionSupport } = ChromeUtils.importESModule(
  "resource:///modules/ExtensionSupport.sys.mjs"
);

function listFolders() {
  const folders = new Map();
  for (const account of MailServices.accounts.accounts) {
    const server = account.incomingServer;
    if (!server?.rootFolder || server.hidden) {
      continue;
    }
    const accountName = server.prettyName || server.hostName;
    const login = server.username;
    const detail = [login !== accountName ? login : "", server.hostName]
      .filter(Boolean).join(" · ");
    function visit(parent, prefix, nameParts = []) {
      for (const folder of parent.subFolders) {
        const path = prefix ? `${prefix} / ${folder.name}` : folder.name;
        const fullNameParts = [...nameParts, folder.name];
        folders.set(folder.URI, {
          uri: folder.URI,
          name: folder.name,
          path,
          accountKey: server.key,
          imapName: fullNameParts.join("."),
          reversedImapName: [...fullNameParts].reverse().join("."),
          accountName,
          detail,
        });
        visit(folder, path, fullNameParts);
      }
    }
    visit(server.rootFolder, "");
  }
  return [...folders.values()];
}

this.folderAliases = class extends ExtensionCommon.ExtensionAPI {
  aliases = new Map();
  originalNames = new Set();
  accountColors = {};
  changeListeners = new Set();
  windows = new Map();
  watching = false;

  update(state) {
    const { document, rows } = state;
    for (const [row, original] of rows) {
      if (!row.isConnected) {
        this.restore(row, original);
        rows.delete(row);
      }
    }
    const tree = document.getElementById("folderTree");
    for (const row of tree?.querySelectorAll('li[is="folder-tree-row"]') ?? []) {
      const alias = this.visibleAlias(row.uri);
      const previous = rows.get(row);
      if (!this.supportsAliasMode(row.modeName) || !alias) {
        if (previous) {
          this.restore(row, previous);
          rows.delete(row);
        }
        this.applyAccountColor(row, false);
        continue;
      }
      const original = previous;
      const originalName = original && row.name === original.alias
        ? original.name : row.name;
      rows.set(row, {
        name: originalName,
        fullName: original && row.fullName === original.alias ? original.fullName : row.fullName,
        alias,
      });
      row.name = alias;
      row.fullName = alias;
      this.applyAccountColor(row, true, originalName);
    }
  }

  supportsAliasMode(modeName) {
    return ["unread", "recent", "favorite"].includes(modeName);
  }

  applyAccountColor(row, aliasVisible, originalName = row.name) {
    const label = row.querySelector(".name");
    if (!label) {
      return;
    }
    let folder;
    try {
      folder = MailServices.folderLookup.getFolderForURL(row.uri);
    } catch {}
    const config = folder?.server?.key
      ? this.accountColors[folder.server.key]
      : undefined;
    const text = label.textContent;
    let start = -1;
    let end = -1;
    if (config?.color && config.target === "alias" && aliasVisible && text) {
      start = 0;
      end = text.length;
    } else if (config?.color && config.target === "original-prefix" && !aliasVisible) {
      const separators = [" - ", " — ", " – "];
      const positions = separators.map(separator => text.indexOf(separator)).filter(index => index > 0);
      const accountAt = text.indexOf(" @");
      if (accountAt > 0) positions.push(accountAt);
      start = 0;
      end = positions.length ? Math.min(...positions) : text.length;
    } else if (config?.color && config.target === "imap-folder" && folder?.name) {
      start = text.indexOf(folder.name);
      if (start >= 0) end = start + folder.name.length;
    }

    const marker = label.querySelector(":scope > [data-folder-alias-colored]");
    if (start < 0 || end <= start) {
      if (marker) {
        label.textContent = text;
        label.removeAttribute("data-folder-alias-color");
        label.removeAttribute("data-folder-alias-range");
      }
      return;
    }
    const range = `${start}:${end}`;
    if (marker && label.dataset.folderAliasColor === config.color &&
        label.dataset.folderAliasRange === range) {
      return;
    }
    const colored = label.ownerDocument.createElement("span");
    colored.dataset.folderAliasColored = "true";
    colored.style.color = config.color;
    colored.textContent = text.slice(start, end);
    label.replaceChildren(
      label.ownerDocument.createTextNode(text.slice(0, start)),
      colored,
      label.ownerDocument.createTextNode(text.slice(end)),
    );
    label.dataset.folderAliasColor = config.color;
    label.dataset.folderAliasRange = range;
  }

  visibleAlias(uri) {
    return this.originalNames.has(uri) ? undefined : this.aliases.get(uri);
  }

  addMenu(state, tree) {
    const { document } = state;
    const popup = document.getElementById("folderPaneContext");
    if (!popup) {
      return;
    }

    const toggle = document.createXULElement("menuitem");
    const edit = document.createXULElement("menuitem");
    const useImapName = document.createXULElement("menuitem");
    const reverseImapName = document.createXULElement("menuitem");
    const clearAlias = document.createXULElement("menuitem");
    const separator = document.createXULElement("menuseparator");
    const items = [separator, toggle, edit, useImapName, reverseImapName, clearAlias];
    for (const item of items) {
      item.hidden = true;
    }
    popup.append(...items);

    const controller = new document.defaultView.AbortController();
    const { signal } = controller;
    let targetRow;
    let uri;

    // Capture the actual row before Thunderbird opens the popup. The same
    // folder can appear in the Unread and All Folders sections simultaneously.
    tree.addEventListener("contextmenu", event => {
      targetRow = event.button === 2
        ? event.target.closest('li[is="folder-tree-row"]')
        : tree.selectedRow;
    }, { capture: true, signal });

    popup.addEventListener("popupshowing", event => {
      if (event.target !== popup) {
        return;
      }
      uri = this.supportsAliasMode(targetRow?.modeName) ? targetRow.uri : undefined;
      const originalName = state.rows.get(targetRow)?.name ?? targetRow?.name;
      const folderView = {
        unread: "Unread Folders",
        recent: "Recent Folders",
        favorite: "Favorite Folders",
      }[targetRow?.modeName];
      targetRow = undefined;
      const hasAlias = Boolean(uri && this.aliases.has(uri));
      separator.hidden = edit.hidden = !uri;
      toggle.hidden = !hasAlias;
      useImapName.hidden = reverseImapName.hidden = clearAlias.hidden = !uri;
      toggle.setAttribute("label", this.originalNames.has(uri)
        ? "Use Alias" : "Use Original Name");
      edit.setAttribute("label", hasAlias ? "Change Alias…" : "Set Alias…");
      useImapName.setAttribute("label", "Use Full IMAP Folder Path as Alias");
      reverseImapName.setAttribute("label", "Reverse Full IMAP Folder Path as Alias");
      clearAlias.setAttribute("label", "Clear Alias");
      edit.folderLabel = originalName;
      edit.folderView = folderView;
    }, { signal });

    toggle.addEventListener("command", event => {
      event.stopPropagation();
      if (uri && this.aliases.has(uri)) {
        this.requestChange(uri, "toggle", "");
      }
    }, { signal });

    edit.addEventListener("command", event => {
      event.stopPropagation();
      if (!uri) {
        return;
      }
      const folderUri = uri;
      const value = { value: this.aliases.get(folderUri) ?? "" };
      const accepted = Services.prompt.prompt(
        document.defaultView.browsingContext.topChromeWindow,
        "Folder Alias",
        `Alias for ${edit.folderLabel} in ${edit.folderView}:`,
        value,
        null,
        {}
      );
      if (accepted && value.value.trim()) {
        this.requestChange(folderUri, "save", value.value.trim());
      }
    }, { signal });

    const applyNameAction = async action => {
      if (!uri) return;
      const folder = (await listFolders()).find(item => item.uri === uri);
      if (action === "clear") {
        this.requestChange(uri, "remove", "");
      } else if (folder) {
        const alias = action === "reverse" ? folder.reversedImapName : folder.imapName;
        this.requestChange(uri, "save", alias);
      }
    };
    useImapName.addEventListener("command", event => {
      event.stopPropagation();
      applyNameAction("imap").catch(console.error);
    }, { signal });
    reverseImapName.addEventListener("command", event => {
      event.stopPropagation();
      applyNameAction("reverse").catch(console.error);
    }, { signal });
    clearAlias.addEventListener("command", event => {
      event.stopPropagation();
      applyNameAction("clear").catch(console.error);
    }, { signal });

    state.removeMenu = () => {
      controller.abort();
      for (const item of items) {
        item.remove();
      }
    };
  }

  requestChange(uri, action, alias) {
    for (const fire of this.changeListeners) {
      fire.async(uri, action, alias).catch(console.error);
    }
  }

  restore(row, { name, fullName, alias }) {
    if (row.name === alias) {
      row.name = name;
    }
    if (row.fullName === alias) {
      row.fullName = fullName;
    }
  }

  watchWindow(win) {
    if (this.windows.has(win)) {
      return;
    }
    const panes = new Map();
    const attach = () => {
      const tabmail = win.document.getElementById("tabmail");
      const documents = new Set();
      for (const tab of tabmail.tabInfo) {
        const browser = tab.chromeBrowser;
        if (browser?.currentURI?.spec !== "about:3pane") {
          continue;
        }
        const document = browser.contentDocument;
        const tree = document?.getElementById("folderTree");
        if (!tree) {
          continue;
        }
        documents.add(document);
        if (!panes.has(document)) {
          const state = { document, rows: new Map() };
          state.observer = new win.MutationObserver(records => {
            // Ignore unread count updates. Only labels and added or removed rows matter.
            if (records.some(({ target }) =>
              target.nodeType === 1 && !target.closest(".unread-count, .total-count, .folder-size")
            )) {
              this.update(state);
            }
          });
          state.observer.observe(tree, { childList: true, subtree: true });
          this.addMenu(state, tree);
          panes.set(document, state);
          this.update(state);
        }
      }
      for (const [document, state] of panes) {
        if (!documents.has(document)) {
          state.observer.disconnect();
          state.removeMenu?.();
          panes.delete(document);
        }
      }
    };
    const tabmail = win.document.getElementById("tabmail");
    const controller = new win.AbortController();
    const { signal } = controller;
    tabmail.addEventListener("DOMContentLoaded", attach, { capture: true, signal });
    tabmail.addEventListener("load", attach, { capture: true, signal });
    tabmail.addEventListener("TabSelect", attach, { signal });
    tabmail.addEventListener("TabClose", () => win.setTimeout(() => {
      if (!signal.aborted) {
        attach();
      }
    }, 0), { signal });
    this.windows.set(win, { controller, panes });
    attach();
  }

  unwatchWindow(win, restore = false) {
    const state = this.windows.get(win);
    if (!state) {
      return;
    }
    state.controller.abort();
    for (const { observer, rows, removeMenu } of state.panes.values()) {
      observer.disconnect();
      removeMenu?.();
      if (restore) {
        for (const [row, original] of rows) {
          this.restore(row, original);
        }
      }
    }
    this.windows.delete(win);
  }

  onShutdown(isAppShutdown) {
    if (isAppShutdown || !this.watching) {
      return;
    }
    ExtensionSupport.unregisterWindowListener(this.extension.id);
    for (const win of this.windows.keys()) {
      this.unwatchWindow(win, true);
    }
  }

  getAPI(context) {
    return {
      folderAliases: {
        listFolders,
        onAliasChange: new ExtensionCommon.EventManager({
          context,
          name: "folderAliases.onAliasChange",
          register: fire => {
            this.changeListeners.add(fire);
            return () => this.changeListeners.delete(fire);
          },
        }).api(),
        setAliases: (values, originalNames, accountColors = {}) => {
          this.aliases = new Map(Object.entries(values));
          this.originalNames = new Set(originalNames);
          this.accountColors = accountColors ?? {};
          if (!this.watching) {
            this.watching = ExtensionSupport.registerWindowListener(this.extension.id, {
              chromeURLs: ["chrome://messenger/content/messenger.xhtml"],
              onLoadWindow: win => this.watchWindow(win),
              onUnloadWindow: win => this.unwatchWindow(win),
            });
          }
          for (const { panes } of this.windows.values()) {
            for (const state of panes.values()) {
              this.update(state);
            }
          }
        },
      },
    };
  }
};
