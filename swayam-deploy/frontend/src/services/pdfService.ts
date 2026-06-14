import { ScanResult } from "../types";

export const pdfService = {
  async generateReport(scan: ScanResult) {
    // In a real app, this would be a server-side route using PDFKit.
    // For this demo, we'll use window.print() or a simple client-side PDF generator.
    // Let's use a simple window.print() for now, but we can also use a backend route.
    
    // Create a temporary print window
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const html = `
      <html>
        <head>
          <title>Swayam Report - ${scan.bacteriaId}</title>
          <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;800&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
          <style>
            :root {
              --emerald-500: #10b981;
              --emerald-600: #059669;
              --emerald-700: #047857;
              --gray-50: #f9fafb;
              --gray-100: #f3f4f6;
              --gray-200: #e5e7eb;
              --gray-500: #6b7280;
              --gray-600: #4b5563;
              --gray-900: #111827;
            }
            
            body { 
              font-family: 'Inter', sans-serif; 
              padding: 40px; 
              color: var(--gray-900); 
              background-color: #fff;
              line-height: 1.5;
            }

            .header { 
              display: flex;
              justify-content: space-between;
              align-items: center;
              border-bottom: 1px solid var(--gray-200); 
              padding-bottom: 24px; 
              margin-bottom: 32px; 
            }

            .logo-container {
              display: flex;
              align-items: center;
              gap: 12px;
            }

            .logo-icon {
              width: 44px;
              height: 44px;
              display: flex;
              align-items: center;
              justify-content: center;
              position: relative;
            }

            .logo-svg {
              width: 100%;
              height: 100%;
              filter: drop-shadow(0 2px 4px rgba(0,0,0,0.05));
            }

            .logo-text {
              font-size: 28px;
              font-weight: 800;
              letter-spacing: -0.025em;
              color: #1f2937;
              margin-left: 4px;
            }

            .report-info {
              text-align: right;
              font-family: 'JetBrains Mono', monospace;
              font-size: 10px;
              text-transform: uppercase;
              letter-spacing: 0.1em;
              color: var(--gray-500);
            }

            .title-section {
              margin-bottom: 40px;
            }

            .title { 
              font-size: 32px; 
              font-weight: 800; 
              letter-spacing: -0.05em;
              margin-bottom: 8px;
            }

            .timestamp {
              font-family: 'JetBrains Mono', monospace;
              font-size: 12px;
              color: var(--gray-500);
            }

            .main-grid {
              display: grid;
              grid-template-columns: 1.2fr 0.8fr;
              gap: 32px;
              margin-bottom: 40px;
            }

            .sample-image {
              width: 100%;
              aspect-ratio: 4/3;
              object-fit: cover;
              border-radius: 24px;
              border: 1px solid var(--gray-200);
              box-shadow: 0 4px 20px rgba(0,0,0,0.05);
            }

            .metadata-grid {
              display: grid;
              grid-template-columns: 1fr;
              gap: 16px;
            }

            .meta-item {
              padding: 16px;
              background: var(--gray-50);
              border: 1px solid var(--gray-200);
              border-radius: 16px;
            }

            .label { 
              font-family: 'JetBrains Mono', monospace;
              font-size: 10px; 
              font-weight: 500; 
              color: var(--gray-500); 
              text-transform: uppercase;
              letter-spacing: 0.1em;
              margin-bottom: 4px;
              display: block;
            }

            .value { 
              font-size: 14px;
              font-weight: 600;
              color: var(--gray-900); 
            }

            .result-card { 
              background: var(--gray-50);
              border: 1px solid var(--emerald-500);
              padding: 32px; 
              border-radius: 32px; 
              margin-bottom: 40px;
              position: relative;
              overflow: hidden;
            }

            .result-card::before {
              content: '';
              position: absolute;
              top: 0;
              left: 0;
              width: 4px;
              height: 100%;
              background: var(--emerald-500);
            }

            .bacteria-name { 
              font-size: 28px; 
              font-weight: 800; 
              font-style: italic;
              color: var(--gray-900); 
              margin-bottom: 4px; 
            }

            .confidence { 
              font-family: 'JetBrains Mono', monospace;
              font-size: 14px; 
              font-weight: 600;
              color: var(--emerald-700); 
              margin-bottom: 24px; 
            }

            .details-grid { 
              display: grid; 
              grid-template-columns: 1fr 1fr; 
              gap: 24px; 
            }

            .description-section {
              margin-bottom: 40px;
            }

            .section-title {
              font-family: 'JetBrains Mono', monospace;
              font-size: 12px;
              font-weight: 600;
              text-transform: uppercase;
              letter-spacing: 0.1em;
              color: var(--gray-500);
              margin-bottom: 16px;
              display: block;
            }

            .description-text {
              font-size: 15px;
              line-height: 1.7;
              color: var(--gray-600);
              font-style: italic;
            }

            .footer { 
              margin-top: 64px; 
              font-size: 11px; 
              color: var(--gray-500); 
              text-align: center; 
              border-top: 1px solid var(--gray-200); 
              padding-top: 24px; 
              font-family: 'JetBrains Mono', monospace;
            }

            @media print {
              body { padding: 0; }
              .result-card { break-inside: avoid; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="logo-container">
              <div class="logo-icon">
                <svg viewBox="0 0 100 100" class="logo-svg">
                  <path d="M50 10 A 40 40 0 0 0 10 50 L 30 50 A 20 20 0 0 1 50 30 Z" fill="#a2dce1" />
                  <path d="M10 50 A 40 40 0 0 0 50 90 L 50 70 A 20 20 0 0 1 30 50 Z" fill="#5fa09d" />
                  <path d="M50 90 A 40 40 0 0 0 90 50 A 40 40 0 0 0 50 10 L 50 30 A 20 20 0 0 1 70 50 A 20 20 0 0 1 50 70 Z" fill="#98e0ab" />
                  <circle cx="50" cy="50" r="10" fill="white" />
                </svg>
              </div>
              <div class="logo-text">स्वयम्</div>
            </div>
            <div class="report-info">
              Official Analysis Report<br>
              Ref: ${scan.bacteriaId}
            </div>
          </div>
          
          <div class="title-section">
            <div class="title">Bacterial Identification Report</div>
            <div class="timestamp">Generated on ${new Date(scan.timestamp).toLocaleString()}</div>
          </div>

          <div class="main-grid">
            <img src="${scan.imageUrl}" class="sample-image" alt="Microscopy Sample">
            <div class="metadata-grid">
              <div class="meta-item">
                <span class="label">Sample Identifier</span>
                <span class="value">${scan.bacteriaId}</span>
              </div>
              <div class="meta-item">
                <span class="label">RFID Tracking</span>
                <span class="value">${scan.rfid}</span>
              </div>
              <div class="meta-item">
                <span class="label">Staining Method</span>
                <span class="value">${scan.stainType}</span>
              </div>
              <div class="meta-item">
                <span class="label">Magnification</span>
                <span class="value">${scan.magnification}</span>
              </div>
            </div>
          </div>

          <div class="result-card">
            <div class="bacteria-name">${scan.bacteriaType}</div>
            <div class="confidence">AI Confidence Score: ${(scan.confidence * 100).toFixed(1)}%</div>
            
            <div class="details-grid">
              <div>
                <span class="label">Gram Classification</span>
                <span class="value">${scan.gramType}</span>
              </div>
              <div>
                <span class="label">Morphology</span>
                <span class="value">${scan.shape}</span>
              </div>
              <div>
                <span class="label">Clinical Risk</span>
                <span class="value">${scan.riskLevel}</span>
              </div>
              <div>
                <span class="label">Colony Estimate</span>
                <span class="value">${scan.colonyEstimate} CFU/ml</span>
              </div>
            </div>
          </div>

          <div class="description-section" style="page-break-before: always; padding-top: 40px;">
            <div class="header">
              <div class="logo-container">
                <div class="logo-icon">
                  <svg viewBox="0 0 100 100" class="logo-svg">
                    <path d="M50 10 A 40 40 0 0 0 10 50 L 30 50 A 20 20 0 0 1 50 30 Z" fill="#a2dce1" />
                    <path d="M10 50 A 40 40 0 0 0 50 90 L 50 70 A 20 20 0 0 1 30 50 Z" fill="#5fa09d" />
                    <path d="M50 90 A 40 40 0 0 0 90 50 A 40 40 0 0 0 50 10 L 50 30 A 20 20 0 0 1 70 50 A 20 20 0 0 1 50 70 Z" fill="#98e0ab" />
                    <circle cx="50" cy="50" r="10" fill="white" />
                  </svg>
                </div>
                <div class="logo-text">स्वयम्</div>
              </div>
              <div class="report-info">
                Scientific Analysis Addendum<br>
                Ref: ${scan.bacteriaId}
              </div>
            </div>
            <span class="section-title">Detailed Scientific Analysis</span>
            <div class="description-text">
              ${scan.scientificDescription || scan.description}
            </div>
          </div>

          <div class="footer">
            SWAYAM AI ENGINE • CLINICAL MICROBIOLOGY SUITE • V2.4<br>
            THIS REPORT IS AI-GENERATED. VERIFY WITH A CERTIFIED MICROBIOLOGIST.
          </div>

          <script>
            function checkImages() {
              const images = document.getElementsByTagName('img');
              let loaded = 0;
              if (images.length === 0) {
                window.print();
                return;
              }
              for (let i = 0; i < images.length; i++) {
                if (images[i].complete) {
                  loaded++;
                } else {
                  images[i].onload = () => {
                    loaded++;
                    if (loaded === images.length) {
                      setTimeout(() => window.print(), 500);
                    }
                  };
                  images[i].onerror = () => {
                    loaded++;
                    if (loaded === images.length) {
                      setTimeout(() => window.print(), 500);
                    }
                  };
                }
              }
              if (loaded === images.length) {
                setTimeout(() => window.print(), 500);
              }
            }
            window.onload = checkImages;
          </script>
        </body>
      </html>
    `;

    printWindow.document.write(html);
    printWindow.document.close();
  }
};
