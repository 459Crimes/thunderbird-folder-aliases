const defaults = { folderAliases: {}, originalFolderNames: [], accountColors: {} };

function applySettings({ folderAliases, originalFolderNames, accountColors }) {
  return messenger.folderAliases.setAliases(folderAliases, originalFolderNames, accountColors);
}

let pending = messenger.storage.local.get(defaults).then(applySettings);
pending.catch(console.error);

function changeAlias(uri, action, alias) {
  const change = pending.catch(() => {}).then(async () => {
    const settings = await messenger.storage.local.get(defaults);
    const { folderAliases } = settings;
    const originals = new Set(settings.originalFolderNames);

    if (action === "save") {
      folderAliases[uri] = alias;
      originals.delete(uri);
    } else if (action === "remove") {
      delete folderAliases[uri];
      originals.delete(uri);
    } else if (action === "toggle" && folderAliases[uri]) {
      if (!originals.delete(uri)) {
        originals.add(uri);
      }
    } else {
      return;
    }

    settings.originalFolderNames = [...originals];
    await messenger.storage.local.set(settings);
    await applySettings(settings);
  });
  pending = change;
  return change;
}

messenger.folderAliases.onAliasChange.addListener(changeAlias);
messenger.storage.onChanged.addListener((changes, area) => {
  if (area !== "local" || !changes.accountColors) {
    return;
  }
  pending = pending.catch(() => {}).then(() => messenger.storage.local.get(defaults)).then(applySettings);
  pending.catch(console.error);
});
messenger.runtime.onMessage.addListener(message => {
  if (message?.type === "folderAliasChange") {
    return changeAlias(message.uri, message.action, message.alias);
  }
});
