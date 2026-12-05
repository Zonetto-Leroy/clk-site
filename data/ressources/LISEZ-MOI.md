# Ressources du staff : données

Fichiers lus par les pages **Staff › Ressources** du site. Ce dossier est hors de `public/` : rien
n'est accessible sans compte staff connecté.

## Véhicules

| Fichier | Contenu |
| --- | --- |
| `vehicules.json` | Liste générée par l'outil de scan du serveur (`generer.bat`). À remplacer tel quel. |
| `vehicules/images/*.png` | Captures en jeu, nommées exactement comme le champ `image` du JSON. |
| `vehicules/photos/*` et `vehicules/photos.json` | Photos réelles (Wikimedia Commons, licences libres) avec leur crédit. |
| `vehicules/photos-choix.json` | Facultatif : impose ou retire une photo réelle pour un modèle. |

### Mettre à jour la liste
1. Régénérer `vehicules.json` avec l'outil de scan.
2. Remplacer `data/ressources/vehicules.json` par le nouveau fichier (même nom).
3. Nouvelles captures en jeu : les déposer dans `vehicules/images/`.
4. Nouveaux véhicules de vraies marques : `npm run photos:vehicules` ajoute leurs photos réelles.
5. Commiter et redéployer le site.

### Corriger une photo réelle
Dans `vehicules/photos-choix.json` :

```json
{
  "rs6": "File:Audi RS 6 Avant C7 (front).jpg",
  "ast": false
}
```

Une chaîne impose ce fichier de Wikimedia Commons, `false` retire la photo. Relancer ensuite
`npm run photos:vehicules`.
