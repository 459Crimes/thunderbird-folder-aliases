const accountSelect = document.getElementById("account");
const folderList = document.getElementById("folder-list");
const statusNode = document.getElementById("status");
const selectedUris = new Set();
const selectAll = document.getElementById("select-all");
const bulkAction = document.getElementById("bulk-action");
const applyAction = document.getElementById("apply-action");
const accountColorEnabled = document.getElementById("account-color-enabled");
const accountColor = document.getElementById("account-color");
const accountColorTarget = document.getElementById("account-color-target");
const aliasesKey = "folderAliases";
const originalNamesKey = "originalFolderNames";
const accountColorsKey = "accountColors";
let folders = [];
let folderAliases = {};
let originalNames = new Set();
let accountColors = {};
let settings = {};
let pendingSave = Promise.resolve();

function saveSettings() {
  pendingSave = pendingSave.catch(() => {}).then(() =>
    messenger.storage.local.set({
      [aliasesKey]: folderAliases,
      [originalNamesKey]: [...originalNames],
      [accountColorsKey]: accountColors,
    })
  );
  return pendingSave;
}

function renderFolders() {
  const account = accountSelect.value;
  const visible = folders.filter(folder => folder.accountKey === account);
  folderList.replaceChildren();
  selectAll.checked = visible.length > 0 && visible.every(folder => selectedUris.has(folder.uri));
  selectAll.indeterminate = visible.some(folder => selectedUris.has(folder.uri)) && !selectAll.checked;
  updateSelectionCount();
  document.getElementById("empty").hidden = visible.length > 0;

  for (const folder of visible) {
    const row = document.createElement("tr");
    const selectionCell = document.createElement("td");
    selectionCell.className = "selection-cell";
    const selection = document.createElement("input");
    selection.type = "checkbox";
    selection.checked = selectedUris.has(folder.uri);
    selection.setAttribute("aria-label", `Select ${folder.path}`);
    selection.addEventListener("change", () => {
      if (selection.checked) selectedUris.add(folder.uri);
      else selectedUris.delete(folder.uri);
      renderFolders();
    });
    selectionCell.append(selection);
    const path = document.createElement("th");
    path.scope = "row";
    path.className = "folder-path";
    path.textContent = folder.path;

    const originalCell = document.createElement("td");
    originalCell.className = "original-name";
    originalCell.textContent = `${folder.name} — ${folder.accountName}`;

    const aliasCell = document.createElement("td");
    const alias = document.createElement("input");
    alias.type = "text";
    alias.maxLength = 100;
    alias.autocomplete = "off";
    alias.value = folderAliases[folder.uri] ?? "";
    alias.setAttribute("aria-label", `Alias for ${folder.path}`);
    alias.addEventListener("change", async () => {
      const value = alias.value.trim();
      if (value) {
        folderAliases[folder.uri] = value;
      } else {
        delete folderAliases[folder.uri];
        originalNames.delete(folder.uri);
      }
      try {
        await saveSettings();
        statusNode.textContent = "Alias saved.";
      } catch (error) {
        statusNode.textContent = `Could not save alias: ${error.message}`;
      }
    });
    aliasCell.append(alias);

    const enabledCell = document.createElement("td");
    enabledCell.className = "enabled-cell";
    const enabled = document.createElement("input");
    enabled.type = "checkbox";
    enabled.checked = Boolean(folderAliases[folder.uri]) && !originalNames.has(folder.uri);
    enabled.disabled = !folderAliases[folder.uri];
    enabled.setAttribute("aria-label", `Use alias for ${folder.path}`);
    enabled.addEventListener("change", async () => {
      if (enabled.checked) {
        originalNames.delete(folder.uri);
      } else {
        originalNames.add(folder.uri);
      }
      try {
        await saveSettings();
        statusNode.textContent = "Display setting saved.";
      } catch (error) {
        statusNode.textContent = `Could not save display setting: ${error.message}`;
      }
    });
    enabledCell.append(enabled);

    row.append(selectionCell, path, originalCell, aliasCell, enabledCell);
    folderList.append(row);
  }
}

function renderAccountColor() {
  const config = accountColors[accountSelect.value];
  accountColorEnabled.checked = Boolean(config?.color);
  accountColor.value = config?.color ?? "#e05a33";
  accountColorTarget.value = config?.target ?? "original-prefix";
  accountColor.disabled = !accountColorEnabled.checked;
  accountColorTarget.disabled = !accountColorEnabled.checked;
}

async function saveAccountColor() {
  const accountKey = accountSelect.value;
  if (!accountKey) return;
  const next = { ...accountColors };
  if (accountColorEnabled.checked) {
    next[accountKey] = { color: accountColor.value, target: accountColorTarget.value };
  } else {
    delete next[accountKey];
  }
  accountColors = next;
  try {
    await saveSettings();
    statusNode.textContent = accountColorEnabled.checked
      ? "Account label color saved."
      : "Account label color disabled.";
  } catch (error) {
    statusNode.textContent = `Could not save account color: ${error.message}`;
  }
}

function updateSelectionCount() {
  const count = selectedUris.size;
  document.getElementById("selection-count").textContent = `${count} selected`;
  applyAction.disabled = count === 0 || !bulkAction.value;
}

function aliasFor(folder, action) {
  if (action === "imap") return folder.imapName;
  if (action === "reverse") return folder.reversedImapName;
  return "";
}

async function applyToFolders(items, action) {
  const nextAliases = { ...folderAliases };
  const nextOriginals = new Set(originalNames);
  for (const folder of items) {
    if (action === "clear") {
      delete nextAliases[folder.uri];
      nextOriginals.delete(folder.uri);
    } else {
      nextAliases[folder.uri] = aliasFor(folder, action);
      nextOriginals.delete(folder.uri);
    }
  }
  folderAliases = nextAliases;
  originalNames = nextOriginals;
  try {
    await saveSettings();
    statusNode.textContent = `${items.length} folder${items.length === 1 ? "" : "s"} updated.`;
    renderFolders();
  } catch (error) {
    statusNode.textContent = `Could not update folders: ${error.message}`;
  }
}

selectAll.addEventListener("change", () => {
  const visible = folders.filter(folder => folder.accountKey === accountSelect.value);
  for (const folder of visible) {
    if (selectAll.checked) selectedUris.add(folder.uri);
    else selectedUris.delete(folder.uri);
  }
  renderFolders();
});

bulkAction.addEventListener("change", updateSelectionCount);
applyAction.addEventListener("click", () => {
  const selected = folders.filter(folder => selectedUris.has(folder.uri));
  applyToFolders(selected, bulkAction.value);
});

accountSelect.addEventListener("change", () => {
  selectedUris.clear();
  renderAccountColor();
  renderFolders();
});

accountColorEnabled.addEventListener("change", () => {
  accountColor.disabled = !accountColorEnabled.checked;
  accountColorTarget.disabled = !accountColorEnabled.checked;
  saveAccountColor();
});
accountColor.addEventListener("change", saveAccountColor);
accountColorTarget.addEventListener("change", saveAccountColor);

messenger.storage.onChanged.addListener((changes, area) => {
  if (area !== "local") {
    return;
  }
  if (changes[aliasesKey]) {
    folderAliases = changes[aliasesKey].newValue ?? {};
  }
  if (changes[originalNamesKey]) {
    originalNames = new Set(changes[originalNamesKey].newValue ?? []);
  }
  if (changes[accountColorsKey]) {
    accountColors = changes[accountColorsKey].newValue ?? {};
    renderAccountColor();
  }
  renderFolders();
});

async function init() {
  [folders, settings] = await Promise.all([
    messenger.folderAliases.listFolders(),
    messenger.storage.local.get({
      [aliasesKey]: {},
      [originalNamesKey]: [],
      [accountColorsKey]: {},
    }),
  ]);
  folderAliases = settings[aliasesKey];
  originalNames = new Set(settings[originalNamesKey]);
  accountColors = settings[accountColorsKey];
  folders.sort((a, b) =>
    a.accountName.localeCompare(b.accountName) || a.path.localeCompare(b.path)
  );

  const accounts = [...new Map(folders.map(folder => [folder.accountKey, {
    key: folder.accountKey,
    name: folder.accountName,
  }])).values()];
  for (const account of accounts) {
    const option = document.createElement("option");
    option.value = account.key;
    option.textContent = account.name;
    accountSelect.append(option);
  }

  if (accounts.length) {
    const preferred = accounts.find(account => account.name.toLowerCase().includes("mail@459.network"));
    accountSelect.value = (preferred ?? accounts[0]).key;
  }
  renderAccountColor();
  renderFolders();
}

init().catch(error => {
  statusNode.textContent = `Could not load folders: ${error.message}`;
});
