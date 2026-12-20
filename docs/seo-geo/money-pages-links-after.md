# Money pages: liens internes APRÈS l'intégration, et comparaison

Dix pages sur un seul gabarit (`src/pages/[...money].astro` → `src/components/money-page/MoneyPage.astro`), leur texte dans `src/content/money-pages/*.md`. Mesures du 20 décembre 2026 sur le build local (`INTERIORS_DRAFT_PREVIEW=1 CONTENT_SOURCE=fixtures`, 38 pages), comparées à [money-pages-links-before.md](money-pages-links-before.md).

## Résultat

- **Aucun lien existant vers une autre page n'a disparu** sur les six pages (cinq pages remplacées + Murals). Seuls les renvois internes "#..." de l'ancienne table des matières disparaissent avec elle (la table n'existe plus dans le gabarit) ; les identifiants qu'ils visaient sont tous conservés (voir "Ancres"), donc un lien profond extérieur "page#ancre" arrive toujours au bon endroit. Le build local, sans article publié, ne montre ni guides ni insights : ils sont comparés ci-dessous, page par page, à la production.
- Les liens "/guides" et "/insights" du bandeau de navigation et du pied de page (absents du build local, présents en production) sont rendus par `BaseLayout`, non modifié.
- **Canonical** : identique pour les cinq pages (auto-référencée, sans slash final). **Meta robots** : absente avant et après, les dix pages sont indexables. **Sitemap** : les cinq nouvelles adresses y sont (34 URL listées, dont les dix pages).
- **Ancres** : les anciens identifiants (table des matières de l'ancien gabarit) sont conservés, un par ancien identifiant, sur la section qui répond à la même question (`legacyAnchors` dans `src/content/money-pages.ts`, élément `span.mpx-anchor` sans hauteur). Seul `toc-heading` (titre interne de l'ancienne table des matières, jamais un lien) n'existe plus.
- **Murals** : HTML identique à l'octet près (comparaison normalisée) à l'état d'avant, sauf la phrase ajoutée dans le paragraphe régional avec deux liens (`/gcc`, `/saudi-arabia/murals`).
- Les 30 guides et insights cités dans les textes répondent tous en production (HTTP 200 après la redirection vers l'adresse avec slash).

## Par page

### /what-we-do/public-art/large-scale-murals

- Titre : LARGE-SCALE MURALS | Impact Murals → Large-Scale & Exterior Murals in Dubai | Impact Murals
- H1 : LARGE-SCALE MURALS → Large-scale and exterior murals in Dubai
- Canonical : https://www.impactmurals.ae/what-we-do/public-art/large-scale-murals (inchangée) ; robots : absente
- JSON-LD : ["Organization","WebSite","BreadcrumbList","Service"] (avant : ["Organization","WebSite","BreadcrumbList"])
- Liens du build local : 20 → 24 uniques ; supprimés (hors ancres) : aucun
- Ancres de l'ancien gabarit : toutes présentes
- Liens ajoutés : `/gcc`, `/saudi-arabia/murals`, `/what-we-do/art-for-places/murals`, `/what-we-do/public-art/facade-artwork`
- Guides et insights en production : 6 avant ; 6 sont liés dans le texte du document ; ce bloc (`relatedForCapability`, le même calcul qu'avant, rendu juste avant le contact) les affiche en plus sur les données de production, ce qui garantit qu'aucun ne disparaît même si le texte change

### /what-we-do/art-for-brands/live-painting

- Titre : LIVE PAINTING & LIVE ART PERFORMANCES | Impact Murals → Live Painting for Events in Dubai | Impact Murals
- H1 : LIVE PAINTING & LIVE ART PERFORMANCES → Live painting for brand events in Dubai
- Canonical : https://www.impactmurals.ae/what-we-do/art-for-brands/live-painting (inchangée) ; robots : absente
- JSON-LD : ["Organization","WebSite","BreadcrumbList","Service"] (avant : ["Organization","WebSite","BreadcrumbList"])
- Liens du build local : 19 → 28 uniques ; supprimés (hors ancres) : aucun
- Ancres de l'ancien gabarit : toutes présentes
- Liens ajoutés : `/gcc`, `/saudi-arabia/live-painting`, `/what-we-do/art-for-brands/brand-activations`, `/what-we-do/art-for-brands/creative-workshops`, `/what-we-do/art-for-brands/participatory-art`, `/what-we-do/art-for-brands/product-customisation`, `/what-we-do/art-for-places/murals`
- Guides et insights en production : 6 avant ; 6 sont liés dans le texte du document ; ce bloc (`relatedForCapability`, le même calcul qu'avant, rendu juste avant le contact) les affiche en plus sur les données de production, ce qui garantit qu'aucun ne disparaît même si le texte change

### /what-we-do/art-for-brands/creative-workshops

- Titre : CREATIVE WORKSHOPS & ARTIST-LED SESSIONS | Impact Murals → Corporate Art Workshops & Team Building Dubai | Impact Murals
- H1 : CREATIVE WORKSHOPS & ARTIST-LED SESSIONS → Corporate art workshops and team building in Dubai
- Canonical : https://www.impactmurals.ae/what-we-do/art-for-brands/creative-workshops (inchangée) ; robots : absente
- JSON-LD : ["Organization","WebSite","BreadcrumbList","Service"] (avant : ["Organization","WebSite","BreadcrumbList"])
- Liens du build local : 19 → 24 uniques ; supprimés (hors ancres) : aucun
- Ancres de l'ancien gabarit : toutes présentes
- Liens ajoutés : `/gcc`, `/what-we-do/art-for-brands/brand-activations`, `/what-we-do/art-for-brands/live-painting`, `/what-we-do/art-for-brands/participatory-art`, `/what-we-do/art-for-brands/product-customisation`
- Guides et insights en production : 6 avant ; 6 sont liés dans le texte du document ; ce bloc (`relatedForCapability`, le même calcul qu'avant, rendu juste avant le contact) les affiche en plus sur les données de production, ce qui garantit qu'aucun ne disparaît même si le texte change

### /what-we-do/art-for-brands/product-customisation

- Titre : PRODUCT, OBJECT & MERCHANDISE CUSTOMISATION | Impact Murals → Live Customisation for Events in Dubai | Impact Murals
- H1 : PRODUCT, OBJECT & MERCHANDISE CUSTOMISATION → Live product customisation for brand events in Dubai
- Canonical : https://www.impactmurals.ae/what-we-do/art-for-brands/product-customisation (inchangée) ; robots : absente
- JSON-LD : ["Organization","WebSite","BreadcrumbList","Service"] (avant : ["Organization","WebSite","BreadcrumbList"])
- Liens du build local : 13 → 22 uniques ; supprimés (hors ancres) : aucun
- Ancres de l'ancien gabarit : toutes présentes
- Liens ajoutés : `/gcc`, `/what-we-do/art-for-brands/brand-activations`, `/what-we-do/art-for-brands/live-painting`
- Guides et insights en production : 6 avant ; 6 sont liés dans le texte du document ; ce bloc (`relatedForCapability`, le même calcul qu'avant, rendu juste avant le contact) les affiche en plus sur les données de production, ce qui garantit qu'aucun ne disparaît même si le texte change

### /what-we-do/art-for-brands/brand-activations

- Titre : BRAND ACTIVATIONS, LAUNCHES & EVENT ARTWORK | Impact Murals → Art-Led Brand Activations & Launches | Impact Murals
- H1 : BRAND ACTIVATIONS, LAUNCHES & EVENT ARTWORK → Art-led brand activations in Dubai and the GCC
- Canonical : https://www.impactmurals.ae/what-we-do/art-for-brands/brand-activations (inchangée) ; robots : absente
- JSON-LD : ["Organization","WebSite","BreadcrumbList","Service"] (avant : ["Organization","WebSite","BreadcrumbList"])
- Liens du build local : 18 → 27 uniques ; supprimés (hors ancres) : aucun
- Ancres de l'ancien gabarit : toutes présentes
- Liens ajoutés : `/gcc`, `/saudi-arabia/live-painting`, `/what-we-do/art-for-brands/branded-murals`, `/what-we-do/art-for-brands/creative-workshops`, `/what-we-do/art-for-brands/live-painting`, `/what-we-do/art-for-brands/participatory-art`, `/what-we-do/art-for-brands/product-customisation`
- Guides et insights en production : 6 avant ; 6 sont liés dans le texte du document ; ce bloc (`relatedForCapability`, le même calcul qu'avant, rendu juste avant le contact) les affiche en plus sur les données de production, ce qui garantit qu'aucun ne disparaît même si le texte change

### /what-we-do/art-for-places/murals

- Titre : Mural Artists in Dubai | Commercial Murals | Impact Murals → Mural Artists in Dubai | Commercial Murals | Impact Murals
- H1 : Custom murals for commercial spaces → Custom murals for commercial spaces
- Canonical : https://www.impactmurals.ae/what-we-do/art-for-places/murals (inchangée) ; robots : absente
- JSON-LD : ["Organization","WebSite","BreadcrumbList","Service"] (avant : ["Organization","WebSite","BreadcrumbList","Service"])
- Liens du build local : 15 → 17 uniques ; supprimés (hors ancres) : aucun
- Ancres de l'ancien gabarit : toutes présentes
- Liens ajoutés : `/gcc`, `/saudi-arabia/murals`
- Guides en production : 6, inchangés (bloc "guides associés" de la page, non modifié)

## Maillage régional (nouveau)

| Page | Liée depuis |
| --- | --- |
| `/gcc` | large-scale-murals, live-painting, creative-workshops, product-customisation, brand-activations, saudi-arabia-murals, saudi-arabia-live-painting, qatar, kuwait, murals (région) |
| `/saudi-arabia/murals` | large-scale-murals, gcc, saudi-arabia-live-painting, murals (région) |
| `/saudi-arabia/live-painting` | live-painting, brand-activations, gcc, saudi-arabia-murals |
| `/qatar` | gcc |
| `/kuwait` | gcc |

Règles tenues : `/gcc` est le pivot (il lie les quatre pages nationales et les services) ; chaque page nationale lie `/gcc` et les services pertinents ; chaque page de service lie `/gcc` et au plus une page nationale (Saudi Arabia Murals depuis Large-Scale et Murals, Saudi Arabia Live Painting depuis Live Painting et Brand Activations) ; aucun lien tous-vers-tous. Les deux pages saoudiennes se lient l'une à l'autre et gardent des intentions distinctes (murales commerciales, live painting et activations). Vérifié par `tests/money-pages.test.mjs`.
