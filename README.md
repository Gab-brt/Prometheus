# Prometheus 0.3.0-beta.1 — Reverse Learning

Application locale pour Windows 11 x64. La priorité est de savoir lire, prédire et écrire du Python sans assistance.

## Démarrer

Dans le dossier Prometheus-Windows, lancer **Prometheus.cmd**. Pour une archive ZIP, extraire tout le dossier avant le lancement. Garder les fichiers ensemble. Edge et Windows 11 sont attendus. La fenêtre de terminal réduite sert le contenu local. La fermer termine le serveur. Le serveur s'arrête après cinq minutes sans contact avec l'interface. Après une veille prolongée, relancer si nécessaire. Éviter les sessions simultanées car elles partagent la sauvegarde.

## Première séance

1. Ouvrir **Apprendre**. Le phénix indique l’activité actuelle. Cliquer sur **Commencer** ou sur la vignette. **Archipels** permet de choisir parmi six îles Python. Les boucles proposent six activités, les cinq autres îles trois chacune. Une étape rapporte ses XP à la première validation. Chaque tranche de 150 XP donne un niveau.
2. Dans **Découvrir for**, cliquer sur un cube, puis parcourir les tours. Avant chaque clic, prédire la prochaine valeur de i.
3. Manipuler les arguments de **range()**, puis répondre au quiz **Prédire la sortie** puis expliquer à voix haute pourquoi la dernière borne est exclue.
4. Passer à **Écrire une boucle**. Le résultat attendu reste visible en entraînement. Le bouton Exécuter lance le programme. Vérifier teste la sortie et certains éléments de structure. Après trois échecs, une correction est disponible.
5. Activer le mode examen pour un brouillon distinct sans indices. Pour reproduire les conditions sur papier, écrire d'abord la solution à la main puis la recopier sans correction.
6. Terminer la question sur **while** et le compte à rebours. Ouvrir **Compétences** pour reprendre les erreurs et **Révisions** pour réviser les six cartes. Les coches correspondent à des résultats sur des activités précises. Elles ne mesurent pas la maîtrise générale.

## Comprendre un projet

1. Dans **Mes projets → Reverse Learning**, choisis **Explorer la démo**. La démo Tempo contient trois modules Python. Pour ton propre projet, préfère **Choisir un dossier** afin de conserver les chemins relatifs.
2. Lis le point de départ suggéré. Dans la démo, sélectionne la ligne 7 de main.py puis le bouton vers rythme.py. Observe la boucle, sa condition et le calcul des secondes par battement. Clique sur la ligne 7 de rythme.py puis **Simuler le calcul**. Essaie 120 BPM puis 60. Pourquoi le programme ignore-t-il 0 ?
3. **À toi de jouer** masque un fragment. Reconstitue le texte exact en trois essais. Une autre écriture peut être correcte en Python et différer du texte attendu. **Quiz sur les appels** apparaît si des appels entre fichiers ont été reliés. Ces exercices sont temporaires et ne donnent aucun XP.
4. Si tu as Ollama, ouvre **Tuteur IA local**, sélectionne un modèle de dialogue local compatible avec les sorties structurées et clique sur **Expliquer par IA**. L'explication et la question sont des pistes à vérifier. Le reste de la lecture fonctionne sans modèle.
5. Le projet reste en mémoire pendant la navigation. **Fermer le projet** ou recharger la fenêtre retire la sélection. **Copier dans l’atelier** remplace après confirmation le brouillon enregistré par les 5 000 premiers caractères du fichier Python, sans ses dépendances. L'atelier conserve ses restrictions d'exécution.

### Limites et confidentialité

- Python, JavaScript et TypeScript, y compris JSX et TSX, en UTF-8. 200 fichiers, 300 000 octets par fichier et 5 Mo au total. Les fichiers cachés, dépendances usuelles, répertoires de compilation et certains noms sensibles sont exclus. Un dossier de sources ciblé donne de meilleurs résultats. Évite les secrets, les filtres par nom sont incomplets.
- Analyse syntaxique locale sans exécuter le projet. L'ordre des fichiers et les liens sont des estimations. Les imports dynamiques, réexportations, alias de configuration, héritages et masquages de noms peuvent manquer ou induire en erreur. La simulation est limitée aux affectations Python avec une opération simple et deux opérandes entiers. Elle ignore le flux de contrôle.
- Aucune indexation persistante du dossier. À ta demande, le tuteur transmet le chemin relatif, la portée, 16 lignes au maximum (200 caractères chacune), la ligne choisie et jusqu'à cinq liens utiles au service Ollama local. Les réponses peuvent être inexactes même avec un format valide. L'application n'installe aucun modèle.

## Mes projets → Mes documents et Atelier

- Import de texte PDF (100 pages maximum), TXT, MD et PY. 10 documents maximum, chacun de 20 Mo au plus et limité à 200 000 caractères extraits. Les scans demandent une transcription préalable. L'extraction peut dégrader les formules et l'indentation.
- Retrouver les termes du document dans des extraits à trous, avec jusqu'à 30 questions par document. Les suggestions de leçons utilisent des mots-clés.
- Sélectionner un extrait, puis cliquer sur Atelier pour le modifier sans toucher au fichier initial. Le transfert remplace le brouillon libre. L'exécution exige un clic explicite. Le débogueur présente les valeurs avant chaque ligne et aux retours, jusqu'à 100 étapes.
- Le bouton IA envoie uniquement un extrait (3 200 caractères maximum) à l'API locale d'Ollama sur le port 11434, si disponible. Un modèle local est choisi en donnant priorité aux noms contenant « coder ». Vérifier ses explications avec le support et la trace. Les tests de sortie et les six leçons restent utilisables sans IA.
- L'interpréteur Python embarqué via Pyodide est limité à des exercices élémentaires. Pas d'imports, de méthodes d'objets, de fichiers ni de saisie interactive. Limite de 5 000 caractères et environ 3 secondes d'exécution. Ne lancer que des extraits de confiance. Certaines solutions valides écrites différemment peuvent nécessiter une adaptation aux consignes. La validation automatique est partielle.

## Données

Le service écoute sur 127.0.0.1, sur un port aléatoire. La base SQLite de l'utilisateur se trouve dans `%LOCALAPPDATA%\PrometheusStudy\progression.db`. Elle contient les textes importés, les brouillons, les résultats et jusqu'à 100 erreurs, en clair. Fermer l'application et son serveur avant de copier la base pour sauvegarde. Aucun fichier original n'est modifié. Retirer un document ne supprime pas les copies transférées dans les brouillons.

## Développement

Sources React et JavaScript, Node 24, pnpm 11. Installer avec `pnpm install --ignore-scripts`, puis `pnpm build` et `pnpm start`. Le serveur utilise node:sqlite. Pour les tests unitaires, lancer `node --test tests/*.test.mjs`. Pour tester les interactions après compilation, lancer `node tests/smoke.mjs` avec Edge disponible. Ajouter `--ia` pour interroger Ollama sur un exemple Python fictif.

- src/Journey.jsx, src/journey.mjs et src/night.css gèrent le thème B, les îles et la progression.
- src/lessons.mjs contient le parcours, les réponses et le calendrier des cartes.
- src/main.jsx contient les vues et la progression.
- src/Practice.jsx et src/practice.mjs assurent la révision des supports.
- src/Projects.jsx fournit le lecteur, les exercices et le tuteur. src/projectLoader.mjs supervise le worker. src/reverse.mjs relie les modules et construit les activités.
- public/analyze.js lit JS/TS avec [l’API du compilateur TypeScript](https://github.com/microsoft/TypeScript/wiki/Using-the-Compiler-API). public/analysis.py utilise [ast](https://docs.python.org/3/library/ast.html) via Pyodide. Le dossier provient de [webkitdirectory](https://developer.mozilla.org/en-US/docs/Web/API/HTMLInputElement/webkitdirectory).
- Le tuteur utilise [les réponses structurées d’Ollama](https://docs.ollama.com/capabilities/structured-outputs) sur [l’API de conversation](https://docs.ollama.com/api/chat). Un modèle doit déjà être installé sur le poste. Les tests avec --ia utilisent les exemples fournis.
- public/runner.js lance Pyodide dans un worker dédié.
- server.mjs gère le service local, SQLite et la connexion à Ollama.
- prepare.mjs compile l'interface avec esbuild-wasm et copie le runtime Python.

La distribution portable réunit dist, server.mjs, Prometheus.cmd, le binaire officiel signé node.exe 24.22.3 et les licences. Ne pas versionner de documents personnels ou de bases de progression.

## Relancer après fermeture

Double-cliquer sur Prometheus.cmd. L’adresse locale change au démarrage, donc une ancienne adresse Edge ne fonctionne plus. Depuis un clone Git, installer Node 24 et pnpm 11 puis exécuter les commandes de développement ci-dessus avant le premier lancement.
