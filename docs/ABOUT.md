# About Folder Aliases

Folder Aliases is a Thunderbird extension for people who use **Unread Folders**, **Recent Folders**, or **Favorite Folders** and need more context than the native folder label provides. It can show a local nickname, a full IMAP hierarchy, or a reversed hierarchy without changing the folder on the mail server.

## How it works

Thunderbird renders folder rows in its folder pane. The extension watches the folder tree, identifies rows in Unread, Recent, and Favorite modes, and changes the row’s display text when a saved alias is enabled. It keeps the original text so it can restore it when the alias is turned off or the extension shuts down. Account colors style a selected part of that visible text.

The options page gets account and folder names from Thunderbird’s local account/folder metadata. Alias values are stored by folder URI. Color preferences are stored by Thunderbird account key. The server’s IMAP namespace, folder names, messages, and message contents are not changed.

## Data and privacy

The extension declares the WebExtension `storage` permission and includes a Thunderbird Experiment API. The Experiment API is needed because the standard extension APIs do not provide a way to change native folder-pane row labels. Its code reads folder/account metadata and updates the folder pane; it does not read message bodies or make network requests.

All alias, display-mode, and color settings use `messenger.storage.local` in the active Thunderbird profile. They stay on that profile unless the profile itself is copied or synchronized by another tool.

## Compatibility

- Thunderbird 140 or newer.
- Verified on Thunderbird 140.15 ESR.
- The add-on depends on internal folder-row properties and may need changes after Thunderbird updates.

## Project status

This is a profile-local utility for Thunderbird’s Unread, Recent, and Favorite folder views. It is distributed here as source plus a locally built XPI. No Mozilla Add-ons signing or public release process is claimed by this repository.

## License status

This repository currently has no `LICENSE` file. No open-source reuse or redistribution license has been selected. Contact the repository owner before reusing or redistributing the source.
