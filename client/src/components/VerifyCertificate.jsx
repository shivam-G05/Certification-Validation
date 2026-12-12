import React, { useState } from 'react';
import { verifyCertificate } from '../utils/api';

const formatDate = (iso) =>
  new Date(iso).toLocaleString('en-US', {
    year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit'
  });

const VerifyCertificate = () => {
  const [certId, setCertId] = useState('');
  const [loading, setLoading] = useState(false);
  const [certificate, setCertificate] = useState(null);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setCertificate(null);
    try {
      const result = await verifyCertificate(certId.trim());
      setCertificate(result.certificate);
    } catch (err) {
      setError(err.response?.data?.error || 'Certificate not found');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section>
      <h2>Verify a certificate</h2>
      <p className="lead">Enter a Certificate ID to check it against the blockchain. No wallet needed.</p>

      <div className="card">
        <form onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="certId">Certificate ID</label>
            <input type="text" id="certId" value={certId} onChange={(e) => setCertId(e.target.value)}
              placeholder="0x..." required />
          </div>
          <button type="submit" className="btn btn-block" disabled={loading}>
            {loading ? (<><span className="spinner"></span>Verifying...</>) : 'Verify certificate'}
          </button>
        </form>

        {error && <p className="error-text">{error}</p>}

        {certificate && (
          <div className={`result ${certificate.isValid ? 'valid' : 'invalid'}`}>
            <div className="result-head">
              {certificate.isValid ? 'Valid certificate' : 'This certificate has been revoked'}
            </div>
            <dl className="rows">
              <div className="row"><dt>Student</dt><dd>{certificate.studentName}</dd></div>
              <div className="row"><dt>Course</dt><dd>{certificate.course}</dd></div>
              <div className="row"><dt>Issued</dt><dd>{formatDate(certificate.issueDate)}</dd></div>
              <div className="row"><dt>Issuer</dt><dd><code>{certificate.issuer}</code></dd></div>
              <div className="row">
                <dt>Certificate file</dt>
                <dd>
                  <a href={`https://gateway.pinata.cloud/ipfs/${certificate.ipfsHash}`} target="_blank" rel="noopener noreferrer">
                    View on IPFS
                  </a>
                </dd>
              </div>
            </dl>
          </div>
        )}
      </div>
    </section>
  );
};

export default VerifyCertificate;
