# Neurio / Generac PWRview

Suivez votre moniteur d'énergie Neurio / Generac PWRview dans Gladys : puissance en direct, énergie du jour et production solaire, lues depuis le cloud Neurio.

## Installation

Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes. Cherchez **Neurio / Generac PWRview** et cliquez sur **Installer**.

## Configuration

Créez une application sur le [portail développeur Neurio](https://neurio.docs.apiary.io/) pour obtenir un **identifiant client** et un **secret client**, et saisissez-les dans l'onglet **Configuration**. L'_identifiant du capteur_ est facultatif (le premier capteur du compte est utilisé). Cliquez sur **Tester la connexion**, puis ajoutez l'appareil depuis l'onglet Découverte. Une connexion Internet est nécessaire : les données viennent du cloud Neurio (pas d'accès local).

## Appareils

Un appareil par capteur, avec quatre fonctions : puissance consommée (W), consommation du jour (kWh), puissance produite (W) et production du jour (kWh). Les valeurs sont lues toutes les _Intervalle de rafraîchissement_ secondes (300 par défaut, une minute minimum).

## Scènes et tableaux de bord

- **Déclencheur « Forte consommation »** : se déclenche quand la puissance consommée dépasse le _seuil de forte consommation_ (une fois par dépassement ; 0 le désactive). Variables : `power`, `threshold`.
- **Action « Rafraîchir les mesures Neurio »** : lit le capteur maintenant et renvoie `consumption_power`, `generation_power` et `daily_consumption`.
- **Widget « Énergie Neurio »** : consommation en direct, énergie du jour, état de la connexion cloud et bouton de rafraîchissement.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-neurio-generac-pwrview/issues).
