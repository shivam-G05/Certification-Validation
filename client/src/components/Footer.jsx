import React from 'react';
import { Link } from 'react-router-dom';

const Footer = () => (
  <footer className="footer">
    <div className="footer-inner">
      <span>CertiChain. Certificate verification on Ethereum (Sepolia testnet).</span>
      <div className="footer-links">
        <Link to="/issue">Issue</Link>
        <Link to="/verify">Verify</Link>
        <a href="https://github.com/shivam-G05/Certification-Validation" target="_blank" rel="noopener noreferrer">GitHub</a>
        <a href="https://www.linkedin.com/in/shivam-goel-6236432a8/" target="_blank" rel="noopener noreferrer">LinkedIn</a>
      </div>
    </div>
  </footer>
);

export default Footer;
