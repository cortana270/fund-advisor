# Multi-Client Demo Mode — Spec

## Overview

Pour le proto/démo, permettre à l'advisor de créer et comparer **3 profils clients** avec des paramètres différents. Utile pour :
- Démontrer la flexibilité de l'outil
- Tester avec des cas variés (conservateur vs agressif)
- Montrer la valeur au beau-père rapidement

---

## 🖥️ UX Flow

### État initial

```
┌─────────────────────────────────────────────────────────────────┐
│  MES CLIENTS (Démo)                              [+ Nouveau]    │
│  ─────────────────────────────────────────────────────────────  │
│                                                                  │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐              │
│  │             │  │             │  │             │              │
│  │     +       │  │     +       │  │     +       │              │
│  │   Ajouter   │  │   Ajouter   │  │   Ajouter   │              │
│  │   Client 1  │  │   Client 2  │  │   Client 3  │              │
│  │             │  │             │  │             │              │
│  └─────────────┘  └─────────────┘  └─────────────┘              │
│                                                                  │
│  💡 Créez jusqu'à 3 profils clients pour comparer les           │
│     recommandations selon différents paramètres.                │
└─────────────────────────────────────────────────────────────────┘
```

### Avec clients créés

```
┌─────────────────────────────────────────────────────────────────┐
│  MES CLIENTS (Démo)                              [+ Nouveau]    │
│  ─────────────────────────────────────────────────────────────  │
│                                                                  │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐              │
│  │ 👤 Marie    │  │ 👤 Jean     │  │             │              │
│  │             │  │             │  │     +       │              │
│  │ Risque: Low │  │ Risque: Hi  │  │   Ajouter   │              │
│  │ Horizon: 10+│  │ Horizon: 10+│  │   Client    │              │
│  │ Obj: Revenu │  │ Obj: Crois. │  │             │              │
│  │             │  │             │  │             │              │
│  │ 5 fonds ✓   │  │ 5 fonds ✓   │  │             │              │
│  │             │  │             │  │             │              │
│  │ [Voir] [✏️] │  │ [Voir] [✏️] │  │             │              │
│  └─────────────┘  └─────────────┘  └─────────────┘              │
│                                                                  │
│         [📊 Comparer tous les clients]                          │
└─────────────────────────────────────────────────────────────────┘
```

---

## 📋 Data Model

### Client Profile

```typescript
interface ClientProfile {
  id: string;                    // uuid
  name: string;                  // "Marie Tremblay"
  createdAt: Date;
  
  // Core parameters
  riskTolerance: 'low' | 'medium' | 'high';
  timeHorizon: 'short' | 'medium' | 'long';
  objective: 'growth' | 'income' | 'balanced';
  
  // Optional
  investmentAmount?: number;     // $50,000
  preferredProviders?: string[]; // ['fidelity', 'rbc']
  excludeSectors?: string[];     // ['energy', 'cannabis']
  notes?: string;                // "Retraite dans 15 ans"
  
  // Results (cached)
  recommendations?: FundRecommendation[];
  lastCalculated?: Date;
}
```

### Demo State (localStorage)

```typescript
interface DemoState {
  clients: ClientProfile[];      // max 3
  activeClientId?: string;
}
```

---

## 🔄 User Flows

### Flow 1: Créer un client

```
[+ Nouveau] 
    → Modal/Page "Nouveau Client"
    → Input: Nom, Risque, Horizon, Objectif
    → [Créer]
    → Calcul des recommandations
    → Affiche card client avec "5 fonds ✓"
```

### Flow 2: Voir les recommandations

```
[Voir] sur card client
    → Page résultats (comme avant)
    → Header montre: "Recommandations pour Marie"
    → [← Retour à mes clients]
```

### Flow 3: Modifier un client

```
[✏️] sur card client
    → Modal/Page édition
    → Modifier paramètres
    → [Sauvegarder]
    → Recalcul des recommandations
```

### Flow 4: Comparer les clients

```
[📊 Comparer tous les clients]
    → Page de comparaison
    → Tableau côte-à-côte:
    
    ┌─────────────────────────────────────────────────────────┐
    │  COMPARAISON DES RECOMMANDATIONS                        │
    │                                                         │
    │              │ Marie (Low)    │ Jean (High)   │ Pierre  │
    │  ────────────┼────────────────┼───────────────┼──────── │
    │  #1          │ RBC Monthly    │ Fidelity Tech │ ...     │
    │  #2          │ Mack Conserv.  │ Mack US Growth│ ...     │
    │  #3          │ ...            │ ...           │ ...     │
    │                                                         │
    │  [📄 Exporter comparaison PDF]                          │
    └─────────────────────────────────────────────────────────┘
```

---

## 💾 Persistence

### MVP: localStorage

```javascript
// Save
localStorage.setItem('fundAdvisor_clients', JSON.stringify(clients));

// Load
const clients = JSON.parse(localStorage.getItem('fundAdvisor_clients') || '[]');
```

### Limite: 3 clients max

```javascript
if (clients.length >= 3) {
  showError("Maximum 3 clients en mode démo. Supprimez un client pour en ajouter un nouveau.");
}
```

---

## 🎨 UI Components

### ClientCard

```tsx
interface ClientCardProps {
  client: ClientProfile;
  onView: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

// Shows:
// - Name
// - Risk/Horizon/Objective badges
// - "X fonds recommandés"
// - Action buttons
```

### EmptyClientCard

```tsx
// Clickable placeholder
// Shows: "+ Ajouter Client"
// onClick → Create flow
```

### ClientComparisonTable

```tsx
interface ComparisonTableProps {
  clients: ClientProfile[];
}

// Shows side-by-side recommendations
// Highlights differences
```

---

## 📱 Responsive

| Device | Layout |
|--------|--------|
| Desktop | 3 cards en row |
| Tablet | 2 cards en row, 1 en dessous |
| Mobile | Cards empilées verticalement |

---

## 🎯 Scénarios de test pour le beau-père

### Client 1: Retraité conservateur
- **Nom:** Hélène, 68 ans
- **Risque:** Faible
- **Horizon:** Court terme
- **Objectif:** Revenu
- **Attente:** Money market, bonds, income funds

### Client 2: Jeune professionnel
- **Nom:** Maxime, 28 ans
- **Risque:** Élevé
- **Horizon:** Long terme
- **Objectif:** Croissance
- **Attente:** Equity funds, US growth, tech

### Client 3: Famille mid-life
- **Nom:** Famille Gagnon
- **Risque:** Modéré
- **Horizon:** Moyen terme
- **Objectif:** Équilibré
- **Attente:** Balanced funds, dividend funds

---

## ✅ Acceptance Criteria

- [ ] Peut créer jusqu'à 3 profils clients
- [ ] Chaque profil a ses propres recommandations
- [ ] Peut voir/modifier/supprimer chaque client
- [ ] Peut comparer les recommandations côte-à-côte
- [ ] Data persiste en localStorage (refresh = data toujours là)
- [ ] Export PDF fonctionne pour chaque client
- [ ] Export PDF comparatif fonctionne

---

## 🚀 Implementation Order

1. **ClientProfile data model** + localStorage
2. **ClientCard component** (display only)
3. **Create client flow** (form → save → calculate)
4. **View recommendations** (existing page, with client context)
5. **Edit/Delete client**
6. **Comparison view**
7. **PDF export for comparison**
