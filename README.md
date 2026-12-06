# ia-desk — Pixel Bureau

Double-clique sur **Lancer-Pixel-Bureau.cmd**. La fenêtre de lancement garde le bureau ouvert. L’adresse locale est [127.0.0.1:4763](http://127.0.0.1:4763).

Pour utiliser ce projet sur un autre PC, place le contenu de ce dossier dans un dépôt Git puis clone-le sur la nouvelle machine. Installe Node.js 20 ou ultérieur, Git et le Codex CLI, puis connecte Codex à ton compte. Sous Windows, utilise le lanceur fourni. Sur les autres systèmes, lance `node server.mjs` depuis le dossier du projet et ouvre l’adresse locale affichée. Le code est prévu pour ces systèmes, avec des essais réalisés sous Windows.

Le fichier `.gitignore` exclut `donnees/`, qui contient l’historique, les missions, les worktrees et le cache. Chaque machine crée ses propres données et utilise sa propre connexion Codex et Atlassian. Installe les outils nécessaires aux projets que tu veux compiler, par exemple un JDK pour Java/Spring Boot. Les dépendances du bureau lui-même sont fournies par Node.js.

1. Écris un brief dans **Ta mission pour Max** et lance la mission. Ctrl + Entrée fonctionne aussi.
2. Clique sur un poste pour ouvrir les consignes et les rapports reçus. Le **Journal** montre les actions signalées par Codex. **Démo** rejoue un scénario de 14 secondes, sans utiliser ton compte Codex.
3. Ouvre **Livraison** pour la synthèse et les fichiers téléchargeables. **Missions** donne accès à l’historique. Le dossier de chaque mission se trouve dans `donnees/missions`.

Le bouton **Experts** ouvre un catalogue de 36 spécialités. Le choix **Spring Boot + Angular** donne la priorité aux deux développeurs, à leurs testeurs, à PostgreSQL et aux contrats API. Les profils sont enregistrés comme rôles natifs Codex. Les agents recrutés affichent leur spécialité et leur identifiant distinct dans leur fiche. Le chef doit lancer au moins un sous-agent réel avant de terminer une mission. Un contrôle relance la délégation une fois puis marque la mission en échec si elle reste absente.

Les champs **Ticket Jira et dépôt Git** sont facultatifs et se renseignent à chaque mission. Indique une clé ou une URL Jira, le chemin absolu d’un dépôt Git local et, si souhaité, un nom de branche. Un dépôt renseigné crée un worktree et une branche depuis HEAD dans le dossier de mission. La branche est conservée avec les livrables. Tu peux reprendre les changements dans ce dossier ou les intégrer ensuite avec Git.

**Connecter Atlassian** prépare la connexion OAuth au [MCP officiel Atlassian v2](https://support.atlassian.com/atlassian-ai-gateway/docs/get-started-with-the-atlassian-remote-mcp-server/). Ouvre le lien affiché et autorise ton compte, puis lance la mission. Les identifiants sont gérés par Codex. Aucun site Jira ni dépôt par défaut n’est requis. Les autorisations dépendent de ton compte et des règles de ton organisation. Les questions et demandes de validation du moteur s’affichent dans la console de mission.

Le MCP local **pixel_context** fournit quatre outils ciblés. Il charge un guide à la demande, recherche des lignes de code, lit des extraits numérotés et consulte une page officielle avec cache d’une heure. Les sources Spring Boot et Angular sont indiquées dans les fiches. Les autres profils sont rédigés pour Pixel Bureau. Les agents gardent le modèle configuré dans Codex. Les connecteurs et catalogues de skills génériques sont retirés du contexte des missions du bureau. Les sorties d’outils sont limitées à 2 200 tokens, et les retours des spécialistes sont demandés en 180 mots au plus. Les livrables restent complets.

Le bouton **Tokens** affiche séparément les compteurs d’entrée, de cache et de sortie transmis par Codex pour le chef et les sous-agents. Le cache est inclus dans l’entrée. Le résultat varie selon la mission, les appels d’outils et les mécanismes de cache du moteur.

Le bureau utilise Node.js 20 et le Codex CLI installé et connecté sur ce PC. Il démarre un processus Codex par mission et se connecte avec la session existante. Les missions sont traitées une par une et l’historique est conservé localement. Le chef choisit ses sous-agents selon le brief. Les animations représentent les événements que Codex expose, avec un délai de déplacement visuel. Certains échanges ne comprennent qu’un événement de contact, selon la version du moteur.

Les outils de commande utilisent la protection Windows de Codex avec écriture limitée à la mission. Si cette protection empêche le lancement des commandes, le chef peut toujours enregistrer du texte et du code dans le dossier de mission. Les validations qui exigent d’exécuter des commandes et les livrables binaires dépendent des outils disponibles. Si l’application demande une connexion, lance `codex login` puis réessaie.

Pour démarrer depuis un terminal, exécute `node server.mjs`. Pour vérifier les tests, exécute `node --test` dans ce dossier.
