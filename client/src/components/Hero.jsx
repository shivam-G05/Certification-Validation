import React from 'react';
import { Link } from 'react-router-dom';

const Hero = () => (
  <section className="hero">
    <h1>
      Certificates you can<br />
      <em>verify without trusting anyone.</em>
    </h1>
    <p>
      Authorized issuers store a certificate file on IPFS and record its details on the Ethereum
      blockchain. Anyone can check it with a Certificate ID.
    </p>
    <div className="actions">
      <Link to="/issue" className="btn">Issue a certificate</Link>
      <Link to="/verify" className="btn btn-ghost">Verify a certificate</Link>
    </div>

    <div className="facts">
      <div className="fact">
        <h3>Tamper-proof</h3>
        <p>Records on the blockchain cannot be edited or quietly removed.</p>
      </div>
      <div className="fact">
        <h3>Issuer controlled</h3>
        <p>Only addresses approved by the contract owner can issue certificates.</p>
      </div>
      <div className="fact">
        <h3>Open to verify</h3>
        <p>No account or wallet needed. Paste an ID and get the result.</p>
      </div>
    </div>
  </section>
);

export default Hero;
