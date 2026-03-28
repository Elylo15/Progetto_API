# Portale Spese

Portale web personale per la pianificazione e il monitoraggio delle spese mensili, con obiettivo di risparmio.

## Stack

- **Vue 3** (Composition API, `<script setup>`)
- **Pinia** — state management
- **Vue Router** — hash history
- **Chart.js** — grafici donut e barre
- **Vite** — bundler

## Funzionalità

- **Due conti bancari**: INTESA (principale, stipendio) e REVOLUT (risparmio)
- **Spese fisse** con giorno del mese configurabile + logica banking day (sabato/domenica → lunedì)
- **Spese variabili** giornaliere (tipo: personale / lavoro)
- **Saldo dinamico**: `saldo reale − spese variabili registrate − spese fisse in arrivo`
- **Pianificazione mese prossimo**: `stipendio − fisse − risparmio = disponibile`
- **Pronostico risparmio** basato sulle spese del mese precedente
- **Budget per categoria** con avanzamento e alert sforamento
- **Dark / Light mode** toggle
- **Privacy blur** — nasconde i numeri con un click
- **Navigazione mesi** (← Marzo 2026 →)

## Struttura

```
src/
├── components/
│   ├── AppNavbar.vue       # Navbar sticky con navigazione mesi, dark/blur toggle
│   ├── ExpenseForm.vue     # Form aggiunta spesa variabile
│   ├── ExpenseTable.vue    # Tabella spese (fisse + variabili) con filtri
│   ├── EditModal.vue       # Modal modifica spesa variabile
│   ├── DonutChart.vue      # Grafico distribuzione categorie
│   └── BarChart.vue        # Grafico budget vs effettivo
├── views/
│   ├── Dashboard.vue       # Home: saldo INTESA + REVOLUT + pronostico + grafici
│   ├── SpeseView.vue       # Lista spese del mese + form aggiunta
│   ├── BudgetView.vue      # Budget per categoria con progress bar
│   └── ImpostazioniView.vue# Conti, spese fisse, risparmio, budget categorie
├── stores/
│   ├── finances.js         # Store Pinia principale (tutta la logica finanziaria)
│   └── theme.js            # Dark mode + privacy blur
├── router/
│   └── index.js
├── utils/
│   └── formatters.js       # fmt(), fmtDate(), monthYM(), shiftYM(), ecc.
└── style.css               # CSS variables, componenti globali
```

## Logica saldo

```
Saldo attuale (INTESA) = saldo_reale − spese_variabili_registrate
Saldo previsto fine mese = saldo_attuale − spese_fisse_in_arrivo

Pianificazione mese prossimo:
  Disponibile = stipendio − spese_fisse_totali − risparmio_mensile
  Budget/giorno = disponibile / giorni_del_mese
```

Il saldo reale inserito nelle impostazioni rispecchia il saldo bancario corrente.
Le spese fisse già pagate non vengono sottratte di nuovo (già contabilizzate dalla banca).

## Storage

Tutti i dati sono salvati in **localStorage** (chiave: `portale_spese_v2`).

> Prossimo step: migrazione a **Supabase** per persistenza cloud e accesso multi-dispositivo.

## Setup locale

```bash
npm install
npm run dev
```

## Deploy

```bash
npm run build
# cartella dist/ pronta per Netlify
```

## Roadmap

- [ ] Migrazione dati da localStorage a Supabase
- [ ] Autenticazione via Supabase Auth
- [ ] Deploy su Netlify con env variables
- [ ] Accesso da mobile / multi-dispositivo
