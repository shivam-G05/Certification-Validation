import React, { useState } from 'react';

const CopyButton = ({ text }) => {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <button className="btn btn-ghost btn-small" onClick={copy}>
      {copied ? 'Copied' : 'Copy'}
    </button>
  );
};

const AuthorizationBanner = ({ isAuthorized, owner, userAddress }) => {
  if (isAuthorized) {
    return (
      <div className="notice notice-good">
        <h3>You are an authorized issuer</h3>
        <p>You can issue certificates with this wallet.</p>
        <div className="addr-row">
          <span className="label">Your wallet</span>
          <code>{userAddress}</code>
        </div>
      </div>
    );
  }

  return (
    <div className="notice notice-bad">
      <h3>This wallet is not an authorized issuer</h3>
      <p>
        Send your wallet address to the contract owner and ask them to authorize it.
        Until then the form below is disabled.
      </p>
      <div className="addr-row">
        <span className="label">Your wallet</span>
        <code>{userAddress}</code>
        <CopyButton text={userAddress} />
      </div>
      <div className="addr-row">
        <span className="label">Contract owner</span>
        <code>{owner}</code>
        <CopyButton text={owner} />
      </div>
    </div>
  );
};

export default AuthorizationBanner;
