# Web Interface for Microservice Healthcare Edge-Cloud AIoT Deployment Applications.

## Overview

Healthcare IoT services rely on SLAs that guarantee QoS properties such as latency and availability. These SLAs are usually enforced by centralised providers, which offers little transparency. The arrangement also exposes sensitive deployment data, such as device identifiers, patient links and sensor locations. The project proposes an alternative in which providers prove SLA compliance with **zk-SNARKs (Groth16)**. The proofs are verified natively on the **Sui** blockchain, and smart contracts apply penalties or incentives automatically. Throughout the process, the underlying data stays private.

The project is carried out by Huyen-Trang Le and Huu-Hung Vuong under the supervision of Dr. Adnan Imeri and Prof. Nazim Agoulmine (COSMO Team, ISIBC Laboratory).

## Platform repositories

| Repository                                                          | Role                                                                                                                      |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| [contracts](https://github.com/Shaker-Genopole/contracts)           | Sui Move package: native Groth16 (BLS12-381) verifier registry, SLA escrow, ZK resource negotiation                       |
| [zk-circuits](https://github.com/Shaker-Genopole/zk-circuits)       | `sla_compliance` and `resource_negotiation` circuits, prover and Sui encoders                                             |
| [services](https://github.com/Shaker-Genopole/services)             | Dockerised microservices: api-gateway, telemetry-ingest, edge-agent, scheduler, prover-worker, taskmanager, chain-indexer |
| [infrastructure](https://github.com/Shaker-Genopole/infrastructure) | Compose stack from published images, Kubernetes with autoscaling, Terraform (GKE)                                         |
| **fontend**                                                         | This web console                                                                                                          |

## Architecture

<p align="center">
  <a href="docs/architecture.pdf"><img src="docs/architecture.png" alt="ZK-SLA platform: hospital edge with sensors, edge gateway and edge AI; cloud microservices with web console, API gateway, telemetry ingest, scheduler, RabbitMQ, prover workers and MongoDB; Sui blockchain with the SLA agreement, Groth16 verifier, negotiation and escrow" width="100%"></a>
</p>

_Figure 1. Platform architecture ([PDF](docs/architecture.pdf), source [docs/architecture.drawio](docs/architecture.drawio)). The numbered steps trace one SLA period from sensor to settlement. Icons: Microsoft Azure architecture icons and draw.io basic shapes._

1. Sensors stream vital signs to the edge gateway.
2. The edge AI classifies ECG beats locally and flags anomalies.
3. Pseudonymised batches reach the telemetry ingest, which measures sensor-to-cloud latency.
4. The scheduler queues every SLA period that has ended.
5. A prover worker checks the period and produces a Groth16 proof (BLS12-381).
6. The proof is submitted to Sui and verified natively by `sui::groth16`.
7. The agreement releases the reward, or the consumer claims the penalty after the grace window.

### Verification scenarios

```mermaid
%%{init: {"theme":"base","themeVariables":{"fontFamily":"Arial, Helvetica, sans-serif","fontSize":"22px","lineColor":"#4d4d4d"},"flowchart":{"padding":18,"nodeSpacing":50,"rankSpacing":60,"curve":"basis","htmlLabels":true}}}%%
flowchart TB
  subgraph S1["<b>SLA compliance</b>&nbsp;&nbsp;&nbsp;"]
    direction LR
    t1(["&nbsp;<b>Hidden telemetry</b>&nbsp;"])
    p1{{"&nbsp;<b>Groth16 proof</b>&nbsp;"}}
    v1(["&nbsp;<b>Reward or penalty</b>&nbsp;"])
    t1 --> p1 --> v1
  end
  subgraph S2["<b>Negotiation</b>&nbsp;&nbsp;&nbsp;"]
    direction LR
    t2(["&nbsp;<b>Hidden offer</b>&nbsp;"])
    p2{{"&nbsp;<b>Groth16 proof</b>&nbsp;"}}
    v2(["&nbsp;<b>Offer qualifies</b>&nbsp;"])
    t2 --> p2 --> v2
  end

  S1 ~~~ S2

  classDef secret fill:#f8cecc,stroke:#b85450,color:#3d0d0b,stroke-width:2px
  classDef proof fill:#d5e8d4,stroke:#82b366,color:#14300f,stroke-width:2px
  classDef chain fill:#dae8fc,stroke:#6c8ebf,color:#132a4a,stroke-width:2px
  class t1,t2 secret
  class p1,p2 proof
  class v1,v2 chain
  style S1 fill:#fffaf0,stroke:#d6b656,stroke-width:2px,stroke-dasharray:6 4
  style S2 fill:#faf5ff,stroke:#9673a6,stroke-width:2px,stroke-dasharray:6 4
  linkStyle 0,1,2,3 stroke:#4d4d4d,stroke-width:2.5px
```

## Modules

| Route                         | Module                                                       |
| ----------------------------- | ------------------------------------------------------------ |
| `/landing`                    | Public landing page with a recorded walkthrough per use case |
| `/`                           | Connected verification overview                              |
| `/deployments`                | Deployment registration and joint handover                   |
| `/gateway`                    | Measurement window, gateway controls and receipts            |
| `/oracle`                     | Evidence validation, sealing and witness preview             |
| `/sla-contracts`              | Agreement proposal, acceptance, escrow and closure           |
| `/zk-proofs`, `/proof-lab`    | Proof artifact ledger and interactive pipeline               |
| `/settlements`                | Reward, penalty, proof grace and joint reviews               |
| `/negotiation`                | Resource request, qualification, selection and SLA proposal  |
| `/wallet`                     | Balances and custody / live wallet mode                      |
| `/devices`, `/infrastructure` | Enrolled source inventory and service map                    |
| `/audit-log`, `/help-center`  | Shared activity history and help center                      |

The template's original modules are retained in source. The primary navigation focuses on the healthcare verification demo; live API mode keeps the existing live features.

## Landing page clips

Each use case on `/landing` plays a recording of the real console. Captions, the acting party and the camera follow the timings in `src/features/landing/clips.json`. After a UI change, record them again (needs `ffmpeg` and Chrome):

```bash
VITE_LIVE_API=false pnpm build
pnpm exec vite preview --host 127.0.0.1 --port 45173 --strictPort
BROWSER_CHANNEL=chrome pnpm record:demos          # or: pnpm record:demos comply breach
```

## Data sources

The console has two modes:

- **Offline console (default, `VITE_LIVE_API=false`).** [src/features/demo/model.ts](src/features/demo/model.ts) defines the shared lifecycle transitions and seed records; the store persists them in browser localStorage. The interface carries no simulation labels, but **nothing here is cryptographic**: digests, signatures, Groth16 artifacts, timings, wallets and Sui transactions are placeholders with realistic formats, and no network is contacted. Exported JSON carries `environment: "sandbox"`. The header switches between the Hospital A, MedEdge Cloud and auditor workspaces. `Shift + D` opens the presenter controls (condition of the next period, close a proof window, reset). Wallet autoconnection and the hosted wallet initializer are disabled.
- **Live (`VITE_LIVE_API=true`).** Sign-in, the dashboard KPIs and the proof ledger come from the api-gateway of [services](https://github.com/Shaker-Genopole/services). That means real Groth16 BLS12-381 proofs, telemetry latency and gas. Pages that have no backend endpoint yet keep the synthetic data.

### Demo walkthrough

Sign in with **Hospital demo** (`ops@hospital.demo`, `demo-password-123`). The initial ICU agreement has a sealed compliant period ready to prove. Switch the header to **Provider**, open **Proof Lab**, generate, verify and submit the demo proof. The same period and payout appear in the overview, ledger, settlements and audit trail.

For a new deployment: Provider registers and confirms installation → Consumer approves handover and proposes an SLA → Provider accepts → Consumer emits a scenario in Gateway and seals its evidence in Oracle → Provider proves and submits. Wrong-source/tamper data is blocked; gateway outages require review; valid sealed periods can be claimed only after explicitly advancing the demo grace clock. An Auditor can resume valid evidence or exclude a period without penalty. Resource negotiation creates an SLA proposal after a qualified offer is selected.

The preview roles and localStorage do not enforce real security or provide a tamper-proof log. IoT collection and AI-agent orchestration are represented by mock sources. Backend source attestation and the redesigned evidence-bound circuit are planned work, not implemented by the UI.

## Getting started

Requirements: Node.js ≥ 22 and pnpm 11.

```bash
pnpm install
pnpm dev      # http://localhost:5173
pnpm build    # production bundle in dist/
pnpm test     # Vitest (browser mode)
```

`BROWSER_CHANNEL=chrome pnpm test` uses an installed Chrome instead of downloading Chromium. Tests include demo lifecycle invariants and browser integration flows. Browser integration screenshots are saved under `src/features/demo/__screenshots__/` (git-ignored).

`VITE_CLERK_PUBLISHABLE_KEY` is optional and only enables the `/clerk/*` pages.

Live mode against a local gateway:

```bash
VITE_LIVE_API=true VITE_API_URL=http://localhost:8080 pnpm dev
```

Container image (nginx on port 8080, proxies `/api` to `API_UPSTREAM`):

```bash
docker build -t zk-sla-console .
docker run -p 8088:8080 -e API_UPSTREAM=http://host.docker.internal:8080 zk-sla-console
```

## CI/CD

The GitHub Actions workflow [.github/workflows/ci.yml](.github/workflows/ci.yml) lints, tests and builds the project on every push and pull request to `main`. It then deploys to **Vercel**: a production deployment for `main` and a preview deployment for pull requests. To enable deployment, add the repository secrets `VERCEL_TOKEN`, `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID`.

## Stack

React 19, TypeScript, Vite, TanStack Router/Query/Table, shadcn/ui, Tailwind CSS 4, Recharts.

## Acknowledgements

The UI is built on [shadcn-admin](https://github.com/satnaing/shadcn-admin) by Sat Naing (MIT licence).
