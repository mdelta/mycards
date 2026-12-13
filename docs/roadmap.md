# Roadmap

Ideas for releases after 1.0. An idea gets a version number only after it has been clarified with
the product owner and recorded in [arc42](architecture/arc42.md), an ADR and the
[implementation plan](implementation-plan.md).

| ID   | Feature                                  | Version     |
| ---- | ---------------------------------------- | ----------- |
| RM-1 | Show the right card at a shop's location | Not planned |

## RM-1: Show the right card at a shop's location

**Idea:** MyCards uses the phone's location to show the card of the shop the user is in. A card can
have several saved locations, for example the branches of a supermarket chain where the user shops.

**Affected decisions:** MyCards has no location permission today (ADR-0005), and the privacy policy
and the Play data safety form say so. This feature changes both.

**Open questions:**

- How it shows the card: a notification, the Quick Settings tile, or only when the app is opened.
- Foreground location only (when the app is open) or background location (geofences). Google Play
  reviews background location separately and requires a justification.
- How locations are saved: the current location in the shop, a point on a map, or an address.
- Radius and what happens when several cards match one place.
- Whether locations are included in the MyCards backup. Catima has no location field.
- Battery use and whether the feature is off by default.
