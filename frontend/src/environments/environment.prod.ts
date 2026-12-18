// Configuration de production (ng build).
// Remplacer apiUrl par l'adresse du backend déployé, sans slash final.
// Une chaîne vide appelle le backend sur le même domaine que le frontend (/api/...).
export const environment = {
  production: true,
  apiUrl: '',
};
