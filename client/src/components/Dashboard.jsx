import React, { useState } from 'react';
import contractData from '../contractData.json';

const Dashboard = () => {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(contractData.address);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <section>
      <h2>Dashboard</h2>
      <p className="lead">The smart contract behind CertiChain and how a certificate moves through the system.</p>

      <div className="card">
        <h3>Smart contract</h3>
        <dl className="rows" style={{ padding: 0 }}>
          <div className="row"><dt>Address</dt>
            <dd>
              <code>{contractData.address}</code>{' '}
              <button className="btn btn-ghost btn-small" onClick={copy}>{copied ? 'Copied' : 'Copy'}</button>
            </dd>
          </div>
          <div className="row"><dt>Network</dt><dd>Ethereum Sepolia testnet (chain ID 11155111)</dd></div>
          <div className="row">
            <dt>Explorer</dt>
            <dd>
              <a href={`https://sepolia.etherscan.io/address/${contractData.address}`} target="_blank" rel="noopener noreferrer">
                View on Etherscan
              </a>
            </dd>
          </div>
        </dl>
      </div>

      <div className="card">
        <h3>How it works</h3>
        <ol className="steps">
          <li>
            <div>
              <strong>Upload</strong>
              <p>The certificate file (PDF or image) is pinned to IPFS, which returns a content hash.</p>
            </div>
          </li>
          <li>
            <div>
              <strong>Record</strong>
              <p>The name, course, IPFS hash, date and issuer are written to the smart contract, which returns a Certificate ID.</p>
            </div>
          </li>
          <li>
            <div>
              <strong>Verify</strong>
              <p>Anyone enters the Certificate ID and reads the record straight from the blockchain.</p>
            </div>
          </li>
        </ol>
      </div>

      <div className="card">
        <h3>What the contract supports</h3>
        <ul className="list">
          <li>Owner adds and removes authorized issuers</li>
          <li>Authorized issuers issue certificates</li>
          <li>Anyone verifies a certificate</li>
          <li>The issuer can revoke a certificate (available through the API)</li>
        </ul>
      </div>
    </section>
  );
};

export default Dashboard;
