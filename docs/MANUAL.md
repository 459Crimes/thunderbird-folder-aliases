# User Manual

## Install or update

1. Download `folder-aliases.xpi` from the repository’s file list.
2. In Thunderbird, open **Add-ons and Themes → Extensions**.
3. Open the gear menu and select **Install Add-on From File…**.
4. Choose the XPI and accept Thunderbird’s permission prompt.
5. Restart Thunderbird if it asks you to.
6. Open the extension’s options using the wrench button beside **Folder Aliases for Thunderbird**.

The add-on uses Thunderbird’s Experiment API to change labels in the folder pane. The permission prompt can therefore be broader than the extension’s ordinary `storage` permission.

## Set one alias

1. Choose the account at the top of the options page.
2. Find the folder by its full path. The **Original name** column shows Thunderbird’s current display name.
3. Type a label into the **Alias** field. The change saves when you leave the field.
4. Keep **Use alias** checked to display the alias. Uncheck it to show the original label while retaining the saved alias.
5. Clear the alias field to remove the saved alias.

A folder appears in **Unread Folders**, **Recent Folders**, or **Favorite Folders** when Thunderbird’s normal rules include it in that section. The same alias setting follows the folder URI across all three sections.

## Apply a naming action to several folders

Use the checkbox at the start of a row to select it. The checkbox in the table header selects or clears all rows for the currently chosen account.

Choose an action above the table and click **Apply**:

- **Use full IMAP folder path** joins every level from the account’s folder tree with dots. For example, `example_com / info@` becomes `example_com.info@`.
- **Reverse full IMAP folder path** reverses those levels. The same example becomes `info@.example_com`.
- **Clear selected aliases** removes aliases for selected folders.

These actions affect only selected folders. The full-path actions also turn alias use on for those folders.

## Use the folder context menu

Right-click a folder row in Thunderbird’s **Unread Folders**, **Recent Folders**, or **Favorite Folders** section. The menu provides:

- **Set Alias…** or **Change Alias…** to enter a custom label.
- **Use Original Name** or **Use Alias** to switch what is displayed while retaining the alias.
- **Use Full IMAP Folder Path as Alias**.
- **Reverse Full IMAP Folder Path as Alias**.
- **Clear Alias**.

The extension adds these actions only for rows in those three sections. The same folder may also appear in other folder-pane sections; those rows keep Thunderbird’s normal context menu and labels.

## Color labels by account

The **Account label color** section configures the selected account:

1. Check **Enable color for this account**.
2. Choose a color.
3. Choose the part of the label that should use the color:
   - **Original folder name** colors the leading folder-name text in the native display label, before its account suffix (for example, `INBOX` in `INBOX - username@example.com`).
   - **Entire alias** colors the whole alias when the alias is displayed.
   - **IMAP folder name within path** colors the selected folder’s own name within a full-path alias, regardless of whether the path is forward or reversed.
4. Choose another account to configure its color separately.

Uncheck **Enable color for this account** to remove that account’s color setting.

## Where settings are stored

Aliases, original-name display choices, and account color settings are saved in Thunderbird’s local extension storage for the active profile. They are not written into IMAP folder names and are not synchronized to the mail server by this extension.

The alias map is keyed by Thunderbird folder URI. If a folder is deleted or recreated with a different URI, its old alias may no longer match the new folder.

## Troubleshooting

### The folder still shows its original name

Check that **Use alias** is enabled for that folder, or right-click its row and choose **Use Alias**. Confirm that Thunderbird currently includes the folder in one of the supported sections.

### The account or folder list is empty

Confirm the account is enabled in Thunderbird and that its folders have loaded. Reopen the options page after account changes.

### A bulk action names a folder unexpectedly

The action uses the folder’s full hierarchy as Thunderbird exposes it. Review the full path in the **Folder** column before selecting the action. The operation changes only the local alias.

### The folder pane stops showing aliases after a Thunderbird update

The integration uses Thunderbird’s internal folder-row API. Check for a compatible extension update and review the project’s compatibility notes.

## Remove the extension

Open **Add-ons and Themes → Extensions**, select **Folder Aliases for Thunderbird**, and choose **Remove**. Removing the extension disables its display changes. Settings are stored in the profile’s extension storage and are normally removed when Thunderbird removes the extension.
