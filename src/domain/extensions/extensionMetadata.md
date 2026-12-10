# Extension compatibility

An extension declares which Card Magician versions it supports in its manifest
(`game.json`, `module.json`, `template.json`, `exporter.json` or `cardskin.json`):

```json
{
  "id": "DraftmancerExporter",
  "version": "1.1.0",
  "compatibility": { "cardMagician": ">=1.3.0" }
}
```

`cardMagician` is a semver range checked against the running application version.
It is the only supported key. `isCompatible` treats a release with any other key,
or with an invalid range, as incompatible: the application cannot verify a
requirement it does not understand, so it does not risk installing the release.
A manifest without `compatibility` is treated as compatible with every version.

## Choosing a range
Declare a lower bound: the first application version that provides every feature
the extension relies on, such as a field type or extension API. Card Magician aims
to stay backwards compatible, so an extension is expected to keep working on later
versions, including major ones. Avoid upper bounds; they would mark working
extensions incompatible whenever the application releases a new major version.

When an extension starts depending on a newer application feature, raise its
lower bound and bump the extension's own version so the registry publishes a new
release. Older applications keep receiving the last release whose range they satisfy.

If an application release does break existing extensions, handle it on the
application or registry side, for example by retiring the affected releases,
rather than asking every extension to predict breakage in advance.

## Where it is enforced
- The registry rejects a package whose `compatibility` has another key or an
  invalid range when it is published.
- Registry release selection (`selectRelease`) skips incompatible releases when
  installing, resolving dependencies and planning updates. An outdated extension
  with no compatible newer release is shown as incompatible in the update modal.
- The native registry installer rejects an incompatible release before writing it.
- Installing from a `.cmpkg` file marks incompatible extensions as unavailable.

Extensions that are already installed are not checked when they load.
