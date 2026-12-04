# Folder Aliases for Thunderbird

Give Thunderbird’s **Unread Folders**, **Recent Folders**, and **Favorite Folders** lists names that are easier to recognize. Folder Aliases lets you replace a row’s displayed name with a local alias while keeping the actual IMAP folder and its server-side name unchanged.

> **A display-only helper for Thunderbird’s folder pane.** Your aliases and account color preferences stay in the active Thunderbird profile.

## What it does

- Assign a different display name to any folder in an account.
- Keep a saved alias while switching a folder between its alias and its original display name.
- Select folders in the options page and apply their full IMAP path, its reversed path, or clear their aliases in one operation.
- Set a color per account, then choose whether it colors the original folder-name prefix, the whole active alias, or the folder-name segment in the IMAP path.
- Right-click a row in **Unread Folders**, **Recent Folders**, or **Favorite Folders** to edit it or apply a naming action.

The extension changes only Thunderbird’s displayed row text. It does not rename, move, create, or delete server folders or messages.

## Install

1. Download [`folder-aliases.xpi`](folder-aliases.xpi) from this repository.
2. In Thunderbird, open **Add-ons and Themes → Extensions**.
3. Open the gear menu and choose **Install Add-on From File…**.
4. Select `folder-aliases.xpi` and accept Thunderbird’s permission prompt.
5. Open the add-on’s options (the wrench button) to set aliases and account colors.

This extension uses Thunderbird’s Experiment API to change folder-row display text. Thunderbird may show a broad permission prompt for that capability.

## Quick start

1. In the options page, choose an account.
2. Enter an alias beside a folder and leave **Use alias** checked.
3. To name several folders, select their rows (or use the header checkbox), choose **Use full IMAP folder path**, **Reverse full IMAP folder path**, or **Clear selected aliases**, then click **Apply**.
4. To color labels for that account, enable **Account label color**, choose a color, and select the part of the label to color.

For example, a path shown as `example_com / info@` becomes `example_com.info@` with the full-path action, or `info@.example_com` with the reverse action.

## Documentation

- [User manual](docs/MANUAL.md) — setup, aliases, bulk actions, colors, and troubleshooting.
- [About the project](docs/ABOUT.md) — design, data handling, and compatibility.
- [Changelog](CHANGELOG.md) — notable changes by version.

## Compatibility

Thunderbird 140 or newer is required. The folder-pane integration was verified on Thunderbird 140.15 ESR. Thunderbird’s internal folder-row API can change, so recheck after major Thunderbird updates.

## Build from source

The source is packaged as an XPI with:

```sh
./package.sh
```

The output is `folder-aliases.xpi` in the project directory.

## License

No license has been selected for this project yet. See [About the project](docs/ABOUT.md) before reusing or redistributing the source.
