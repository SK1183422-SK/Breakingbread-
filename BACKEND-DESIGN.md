# Breaking Bread
Food and hospitality website | Design and technology brief

## The guest experience

One domain brings together a hospitality consultancy, an Italian-style pizza and pasta café, and a dessert and coffee café. Guests explore the food online and place their order with the café team in person. The website has no checkout, order intake or payment integration.

### The studio
The homepage introduces the consultancy, explains its approach and gives both cafés a direct entrance. A floating glass navigation bar links to the cafés, approach, services and reviews. The project planner downloads a text brief for a first conversation. It does not transmit contact details.

### The Italian kitchen
A Margherita and a sculpted plate of tagliatelle introduce the pizza and pasta menu. Visitors filter by category and can turn a virtual pizza at the oven. A shared menu link should take a guest straight to the dishes.

### The espresso bar
Tiramisu and an espresso cup introduce the coffee and dessert menu. A visitor can filter the dishes, watch an espresso pour or explore the paired flavours. These interactions are demonstrations of the food.

### Content for launch
The working café names describe each kitchen. Sample dishes and labelled testimonial previews demonstrate the design. Replace them with approved names, menus, ingredient and allergen details, optional INR prices and client-approved quotes. Confirm addresses, service hours and venue photographs before publishing them.

## How the owner publishes

### Today’s frontend
The supplied ZIP contains the three linked public pages. Editing the source HTML updates the preview menus. A build bundles the Three.js scenes and React components. The private content manager described below is the proposed next development phase.

### Editing a menu
An owner signs in, selects a café and opens its draft. Each category contains an ordered list of dishes. A dish has a stable ID, name, description and display state. Optional fields cover a photo, dietary notes, allergens and a price stored in integer paise and displayed in rupees. Staff can add a seasonal dish, hide an item or move a dish between categories.

### Reviewing and publishing
An editor saves a draft with its current version. The API reports a conflict if another person has changed it. A publisher previews the complete menu on desktop and mobile. Publishing atomically creates a revision, switches the public site to it and records who made the change. Restoring an older revision uses the same preview and publish flow.

### Photographs and testimonials
The editor uploads a photograph, checks the crop and writes alternative text. Each quote records the approved wording, attribution and permission note. A publisher selects quotes for the live page. Withdrawing permission removes the quote from publication, clears cached output and prevents older revisions from restoring it.

## Technology and data

### Browser and motion
Semantic HTML and local CSS carry the menus, links and copy. React, TypeScript and Motion power the consultancy components. Three.js draws the food scenes, including separate loaf pieces, ingredient models, tagliatelle, the oven and a ceramic espresso cup. Local WebP assets and photographic fallbacks let the package open offline. Blender and paid 3D services are unnecessary for the supplied work.

### Hosting and permissions
Proposed hosting uses Cloudflare Workers Static Assets for the pages, one Worker for the public and private content API, D1 for editorial data and R2 for uploaded photographs. Cloudflare Access protects the owner interface. The Worker verifies the Access token and site-specific permissions for every private request. Hosting usage is billed under the owner’s Cloudflare plan.

### Storage and release structure
The reference schema has sites, staff, site grants, media records, drafts, immutable releases, a live revision pointer, testimonials and an audit log. Each release contains the public sections, category and dish order, media IDs, hours and approved testimonial references. Public reads resolve only publishable quotes. Keys for storage and publishing stay on the server.

### API surface
GET /api/sites/{slug} returns the published site and menu. Private operations load or save a draft, register a media upload, preview a revision, approve a quote, publish and restore. Use a version precondition for edits and an expected current revision for publication. Validate all item IDs, café ownership, media references and permissions before committing.

## Delivery and launch

### Included in this handoff
The three responsive frontend pages, original food cutouts, code-built Three.js models, local fonts, a shareable offline ZIP and the editorial database design. Guests can browse each menu, switch between cafés and use the consultancy planner. The menu browser needs no account, POS connection, payment keys or purchased 3D connector.

### Production setup
Confirm the purchased domain and the intended public routes. Create separate staging and live Cloudflare bindings for the proposed CMS. Grant the owner and editors access to their sites, upload approved media and publish initial revisions. Map the domain after the owner approves staging. The offline ZIP can be reviewed independently of this work.

### Acceptance checks
Open both café links from the homepage and open each café menu directly. Test category filters and the links back to the consultancy. Check a narrow phone, a desktop, keyboard navigation, reduced motion and a browser without WebGL. For the future CMS, test an editing conflict, unauthorised cross-site editing, publication, rollback and quote withdrawal. Confirm that counter staff handle all orders in person.

### Platform references
[Three.js documentation](https://threejs.org/) · [Cloudflare Static Assets](https://developers.cloudflare.com/workers/static-assets/) · [D1 database](https://developers.cloudflare.com/d1/) · [R2 media storage](https://developers.cloudflare.com/r2/) · [Cloudflare Access](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/)
