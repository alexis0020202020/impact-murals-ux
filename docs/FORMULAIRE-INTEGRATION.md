# Brief de projet : un seul système pour tout le site

Remplace l'ancien module `impact-murals-enquiry` (supprimé). Il n'existe plus
qu'un parcours : la demande courte (deux écrans, trois depuis une page sans service), en feuille plein écran au-dessus de n'importe
quelle page, ou posé dans `/discuss-a-project`.

## Où est quoi

| Rôle | Fichier |
| --- | --- |
| Services, questions, textes, correspondances page → service | `src/content/brief.ts` |
| Logique pure (résolution du service, validation, charge utile) | `src/lib/brief/engine.ts` |
| Envoi Netlify (urlencoded, multipart si fichiers) | `src/lib/brief/transport.ts` |
| Interface (rendu, navigation, fichiers, animation) | `src/lib/brief/app.ts`, `src/styles/brief.css` |
| Ouverture depuis un lien, chargée à la demande | `src/lib/brief/launcher.ts` (monté par `BaseLayout`) |
| Lien présélectionné | `src/components/brief/BriefCta.astro` |
| Formulaire statique lu par Netlify | `src/components/brief/BriefRegistration.astro` |
| Page | `src/pages/discuss-a-project.astro` + `BriefPage.astro` |

## Brancher une nouvelle money page

1. Si le service existe déjà dans `brief.ts`, rien à créer. Sinon ajouter une
   ligne `journey(id, libellé, pilier, indication)` : description libre (avec
   détails facultatifs repliés : lieu, date, budget, références, fichiers), puis
   contact. Seuls le nom et un email ou téléphone sont obligatoires.
2. Mettre le bouton : `<BriefCta service="murals" class="…">Libellé</BriefCta>`.
   `service` accepte un id de service ou un chemin de capability
   (`art-for-places/murals`). Un nom inconnu **fait échouer le build**.
3. Pour une page capability générée : ajouter une ligne à `capabilityServices`
   dans `brief.ts` (un test échoue si une capability n'a pas de service).

Le lien reste un vrai lien vers `/discuss-a-project?service=…` : sans JavaScript,
dans un nouvel onglet et pour les robots, il mène à la page ; avec JavaScript il
ouvre le brief par-dessus la page courante, service déjà choisi.

Anciens liens `?offer=art-for-brands|art-for-places|public-art` : toujours
valides (ils retombent sur le service le plus proche, modifiable).

## Réception (inchangée côté Netlify)

Même formulaire `impact-project-enquiry`, mêmes champs historiques (`offer`,
`offer_label`, `interests`, `brief`, `location`, `timing`, `budget`, `name`,
`email`, `phone`, `company`, `source_path`, `request_id`, `website`) plus
`service`, `service_label`, `references`, `org_type`, `summary` (le brief entier
en lignes lisibles) et trois champs fichier. Le formulaire statique n'est déclaré
que dans `/discuss-a-project` ; ses champs viennent de la même liste que l'envoi.

**Après le prochain déploiement**, vérifier dans Netlify que le formulaire a bien
pris les nouveaux champs, puis faire un envoi de test avec le mot « TEST » et une
pièce jointe (jamais fait en ligne, voir ci-dessous).

## Non vérifié

- Aucun envoi réel (volontaire). L'envoi a été vérifié contre un `fetch`
  simulé : charge utile, nouvelle tentative avec le même `request_id`, erreur.
- Les pièces jointes en multipart n'ont pas été reçues par Netlify. Si Netlify
  refuse la requête, le brief est renvoyé sans les fichiers et le visiteur en
  est informé.
- Clavier virtuel d'un vrai téléphone, Safari et iOS : non testés.
