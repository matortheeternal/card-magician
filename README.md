# card-magician [![Test](https://github.com/matortheeternal/card-magician/actions/workflows/test.yml/badge.svg)](https://github.com/matortheeternal/card-magician/actions/workflows/test.yml)

Card Magician is a cross-platform application for authoring custom playing cards. It currently supports the creation of custom Magic: the Gathering cards, with support for other games planned.

## features

Card Magician currently offers the following features:

- A user extension system for games, templates, card parts, and exporters
- Saving and loading of projects
- Autosave after every change
- Recent projects display
- Card preview
- Editing card fields and options through a form
- Exporting cards as images
- Exporting project information for use on a website
- Exporting projects for Tabletop Simulator
- Pack collation configuration
- Card filtering with Scryfall syntax
- Project metadata configuration
- SVG Set Symbols
- Support for tagging cards and making design notes
- 14 templates for creating Magic: the Gathering cards
- General support for double face cards
- Automatic detection and manual override support for frame elements such as legend crowns, nyx stars, vehicle trim, snow trim, and miracle trim
- Interactive image cropping
- Copying card images directly to your clipboard
- Sorting cards by name, cost, cmc, type, p/t, color, rarity, or collector number
- Standard, borderless, and frameless art sizes
- Standard, devoid, clear, FNM, and inverted frames
- Easy text-driven modal spells, levelers, sagas, planeswalkers, and spacecraft
- Localization support

## alpha

Card Magician will be entering into alpha testing starting on November 1, 2026. Initial adopters will be encouraged to provide feedback during this time to guide continued work on the project.

If you are interested in this project, please consider [joining the discord](https://discord.gg/abAeJKNhKt).

## Linux AppImage file associations

The AppImage bundles a desktop entry and MIME definitions for `.cmproj` and
`.cmpkg`. Desktop registration is opt-in. Use an AppImage desktop integrator that
registers custom MIME types, or extract the AppImage with `--appimage-extract`
and register its files for your user:

1. Keep the executable AppImage at a stable, writable path.
2. Install `squashfs-root/usr/share/mime/packages/card-magician.xml` with
   `xdg-mime install --mode user`.
3. Copy `squashfs-root/card-magician.desktop` to your user applications directory
   (`${XDG_DATA_HOME:-$HOME/.local/share}/applications`). Set its `Exec` to the
   absolute path of the AppImage followed by `%f`. Quote the path if it contains
   spaces.
4. Use your file manager's **Open With** action to choose Card Magician as the
   default for each file type.

In-app updates replace the AppImage at the same path, so the desktop entry can
continue to use it.
