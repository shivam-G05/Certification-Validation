# CertiChain: Project Guide

A technical walkthrough of how CertiChain works: the architecture, the data flow, the smart contract, and what every file does. For setup and run instructions, see [README.md](README.md).

## 1. What it is

CertiChain is a certificate-verification dApp made of five parts:

| Part | Technology | Role |
|---|---|---|
| Frontend | React 18, React Router, Axios, ethers.js | Issue, verify and dashboard pages; MetaMask wallet connection |
| Backend | Node.js, Express 5, multer, ethers.js, Pinata SDK | REST API; uploads files to IPFS; sends transactions to the contract |
| Smart contract | Solidity 0.8.19, Hardhat | Access control and certificate storage on Ethereum Sepolia |
| File storage | IPFS via Pinata | Stores the certificate PDF or image |
| Node provider | Alchemy (or any Sepolia RPC) | Gives the app read/write access to the blockchain |

**Core idea: the file and the proof live in different places.**

- The **file** is stored on IPFS. IPFS is content-addressed, so the CID (hash) changes if even one byte of the file changes.
- The **record** is stored on the blockchain: student name, course, IPFS CID, issue date, issuer address and a revoked flag. Blockchain records cannot be edited afterwards.

Anyone can verify a certificate in seconds, without contacting the issuing institution.

## 2. Architecture

```
 Browser (React)                Backend (Express, Render)           External services
 ───────────────                ─────────────────────────           ─────────────────
 Issue form  ──POST /upload-certificate──▶ multer saves temp file ──▶ Pinata (IPFS) ─▶ returns CID
             ◀─────────── {ipfsHash} ─────  deletes temp file
             ──POST /issue-certificate───▶ ethers Wallet(PRIVATE_KEY) ─▶ Alchemy RPC ─▶ Sepolia contract
             ◀── {certId, txHash} ───────  waits for receipt, reads the CertificateIssued event
 Verify page ──GET /verify-certificate/:id─▶ contract.verifyCertificate() (free read) ─▶ JSON
 Issue page  ──────────── direct RPC read: authorizedIssuers(address), wallet balance ───▶ Alchemy
 MetaMask: gives the browser the user's wallet address (identity); it does not sign the issue transaction
```

Deployment: the frontend and backend are separate Render services. The frontend calls the backend at the URL set in `client/src/utils/api.js`. The backend allows requests only from the origins listed in its CORS configuration in `backend/server.js`.

## 3. Smart contract

File: `contracts/CertificateValidation.sol` (the contract is named `CertificateVerification`).

| Piece | Behaviour |
|---|---|
| `owner` | The deployer's address, set in the constructor |
| `authorizedIssuers` | `mapping(address => bool)` of approved issuers |
| `addIssuer` / `removeIssuer` | `onlyOwner`; add or remove an issuer |
| `Certificate` struct | `studentName`, `course`, `ipfsHash`, `issueDate`, `issuer`, `isRevoked` |
| `issueCertificate` | `onlyIssuer`. Computes `certId = keccak256(name, course, ipfsHash, block.timestamp)`, stores the record, emits `CertificateIssued` |
| `verifyCertificate` | `view` (no gas). Reverts with "Certificate not found" for an unknown ID. Returns the record and `isValid = !isRevoked` |
| `revokeCertificate` | `onlyIssuer`, and only the original issuer may revoke. Sets `isRevoked` and emits `CertificateRevoked` |

Revoking does not delete anything. The record stays on the chain and is reported as revoked.

## 4. Flows

### Issue a certificate

1. The Issue page connects MetaMask and reads `authorizedIssuers(address)` directly over RPC. The form is enabled only for authorized issuers.
2. On submit, the file goes to `POST /upload-certificate`. multer writes a temp file, the Pinata SDK pins it, the temp file is deleted and the CID is returned.
3. The UI calls `POST /issue-certificate` with the name, course and CID. The backend signs and sends the transaction, waits for it to be mined and reads `certId` from the `CertificateIssued` event.
4. The UI shows the Certificate ID, an Etherscan link for the transaction and an IPFS link for the file.

### Verify a certificate

1. The user pastes a Certificate ID. No wallet is needed.
2. The UI calls `GET /verify-certificate/:certId`. The backend performs a read-only contract call.
3. The UI shows Valid or Revoked, with the student, course, issue date, issuer and a link to the IPFS file.

### Revoke a certificate

`POST /revoke-certificate/:certId` is implemented in the backend. The current UI has no page that calls it, so revoking is available through the API only.

## 5. Files

### Smart contract and Hardhat

| File | Purpose |
|---|---|
| `contracts/CertificateValidation.sol` | The smart contract (roles, storage, issue, verify, revoke) |
| `hardhat.config.js` | Hardhat setup: Solidity 0.8.19 with optimizer, local and Sepolia networks, Etherscan key |
| `scripts/deploy.js` | Deploys the contract and writes `{address, abi}` to `backend/contractData.json` and `client/src/contractData.json` |
| `package.json` (root) | Hardhat toolchain |

### Backend (`backend/`)

| File | Purpose |
|---|---|
| `server.js` | Express API: CORS allowlist, upload to Pinata, issue, verify, revoke, health check, 404 and error handlers |
| `addIssuer.js` | One-off script: the owner authorizes their own wallet as an issuer |
| `verify-deployment.js` | Sanity check: is the key the owner, is it an issuer, is the balance sufficient |
| `contractData.json` | Generated contract address and ABI used by the backend |
| `package.json` | Backend dependencies and `npm start` |

### Frontend (`client/`)

| File | Purpose |
|---|---|
| `src/index.js` | React entry point |
| `src/App.js` | Routes (`/`, `/issue`, `/verify`, `/dashboard`; unknown URLs redirect home) and the page layout |
| `src/utils/api.js` | Backend calls, direct RPC reads (authorization, balance) and MetaMask helpers |
| `src/contractData.json` | Copy of the contract address and ABI for the browser |
| `src/components/Navbar.jsx` | Navigation, wallet connect and disconnect, "MetaMask not found" dialog, mobile menu |
| `src/components/Hero.jsx` | Landing page |
| `src/components/IssueCertificate.jsx` | Issue flow: wallet and authorization checks, balance warning, upload, issue, result, toast messages |
| `src/components/VerifyCertificate.jsx` | Verify by Certificate ID and show the result |
| `src/components/AuthorizationBanner.jsx` | Shows whether the connected wallet is an authorized issuer, with the owner's address |
| `src/components/Dashboard.jsx` | Contract details and the "How it works" steps |
| `src/components/Footer.jsx` | Footer links |
| `src/styles.css` | All styling (fonts, colors, layout) |
| `public/index.html`, `padlock.png`, `manifest.json` | HTML shell, favicon and web manifest |

## 6. Known limitations and ideas for improvement

These are worth knowing when discussing the project:

1. **The backend wallet signs the transactions, not MetaMask.** The backend holds one `PRIVATE_KEY`. The UI checks whether the connected MetaMask address is an authorized issuer, but the certificate is issued by the backend's wallet, so `msg.sender` in the contract is the backend wallet. A production design would have the issuer's own wallet sign `issueCertificate` from the browser.
2. **The backend endpoints are not authenticated.** Anyone who knows the API URL can call `/issue-certificate` or `/revoke-certificate`. Fixes: sign-in with a signed wallet message or a token, or move signing to the browser so only the contract decides who may issue.
3. **Hash input encoding.** `abi.encodePacked` with several strings is ambiguous (`"ab","c"` and `"a","bc"` pack identically). The timestamp makes real collisions unlikely, but `abi.encode` is safer.
4. **Privacy.** The student name and course are stored publicly on chain. Storing only a hash of the data plus the IPFS CID would avoid exposing them.
5. **No contract tests yet.** `test/Lock.js` is the Hardhat sample test.
6. **No revoke screen.** The API supports revoking, the UI does not.
7. **Temporary uploads.** Uploaded files are deleted after pinning, because the host's disk is not permanent.

## 7. Housekeeping

Files that are leftovers and can be removed or git-ignored:

- `backend/uploads/*`: temporary upload files that were committed; add `backend/uploads/` to `.gitignore`.
- `test/Lock.js` and `ignition/modules/Lock.js`: Hardhat sample files.
- `client/src/App.test.js`, `client/src/setupTests.js`, `client/src/reportWebVitals.js`, `client/src/logo.svg`, `client/README.md`: create-react-app boilerplate.
- `client/public/logo192.png`, `logo512.png`, `favicon.ico`, `robots.txt`: default create-react-app assets.
- The `gsap` dependency in the root and client `package.json`: no longer used.
