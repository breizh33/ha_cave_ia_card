# Cave IA Card (Lovelace — HACS)

Carte personnalisée Home Assistant au design moderne inspiré des cartes synthétiques (bannière illustrée, tuiles KPI et section accordéon *À boire en priorité*) pour l'intégration **Cave à Vin IA (`cave_ia`)**.

## Fonctionnalités
- **Thème configurable** : mode **Noir** (`dark`), **Blanc** (`light`) ou **Auto** (suit le thème Home Assistant / `switch.cave_ia_dark_mode`), plus bascule rapide directement depuis la carte ou l'éditeur visuel.
- **Bannière supérieure illustrée** : badge d'état (`rangées / total`), titre, résumé synthétique et illustration SVG dédiée cave à vin.
- **3 Tuiles KPI synthétiques** :
  1. `📦` **À ranger** (`non_rangees`)
  2. `🏷️` **Références** (`nb_references`)
  3. `💶` **Valeur estimée** (`sensor.cave_ia_cellar_value`)
- **Liste déroulante « À boire en priorité »** : affiche les **3 premiers vins prioritaires** par défaut et permet de déplier/replier l'ensemble des bouteilles à consommer en priorité avec millésime, couleur, emplacement (case) et niveau d'urgence.
- **Éditeur visuel Lovelace intégré** (`getConfigElement`) + clic vers `/cave-ia`.

## Installation via HACS
1. Ouvre **HACS → Frontend → Menu (⋮) → Dépôts personnalisés**.
2. Ajoute l'URL du dépôt GitHub contenant `cave-ia-card.js` et `hacs.json` avec la catégorie **Tableau de bord (Lovelace)**.
3. Installe **Cave IA Card** puis recharge le navigateur (`Ctrl+F5`).

### Installation manuelle (sans dépôt GitHub)
1. Copie `cave-ia-card.js` dans `config/www/cave-ia-card.js`.
2. Dans Home Assistant, va dans **Paramètres → Tableaux de bord → Ressources (⋮)** et ajoute :
   - URL : `/local/cave-ia-card.js`
   - Type : **Module JavaScript**

## Exemple de configuration YAML
```yaml
type: custom:cave-ia-card
title: Cave à Vin IA
theme: dark # dark | light | auto
show_header_banner: true
show_priority_list: true
priority_preview_count: 3
navigation_path: /cave-ia
```
