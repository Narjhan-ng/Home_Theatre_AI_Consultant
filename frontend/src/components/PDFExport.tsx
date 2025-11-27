interface Props {
  data: any;
  roomData: any;
}

export function PDFExport({ data, roomData }: Props) {
  const handleExportPDF = async () => {
    // Generate HTML content for PDF
    const content = `
      <html>
        <head>
          <title>Home Theater Recommendation Report</title>
          <style>
            body {
              font-family: Arial, sans-serif;
              padding: 40px;
              max-width: 800px;
              margin: 0 auto;
              line-height: 1.6;
            }
            h1 {
              color: #007bff;
              border-bottom: 3px solid #007bff;
              padding-bottom: 10px;
              margin-bottom: 30px;
            }
            h2 {
              color: #333;
              border-bottom: 2px solid #007bff;
              padding-bottom: 5px;
              margin-top: 30px;
              margin-bottom: 15px;
            }
            h3 {
              color: #555;
              margin-top: 20px;
            }
            .section {
              margin-bottom: 30px;
              page-break-inside: avoid;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              margin-top: 15px;
            }
            th, td {
              border: 1px solid #ddd;
              padding: 12px;
              text-align: left;
            }
            th {
              background-color: #f0f0f0;
              font-weight: bold;
            }
            .highlight {
              background-color: #fff3cd;
              padding: 15px;
              border-left: 4px solid #ffc107;
              margin: 15px 0;
            }
            .footer {
              text-align: center;
              color: #666;
              font-size: 12px;
              margin-top: 50px;
              padding-top: 20px;
              border-top: 1px solid #ddd;
            }
            .info-grid {
              display: grid;
              grid-template-columns: 1fr 1fr;
              gap: 10px;
              margin: 15px 0;
            }
            .info-item {
              padding: 10px;
              background-color: #f8f9fa;
              border-radius: 4px;
            }
            @media print {
              body { padding: 20px; }
              .no-print { display: none; }
            }
          </style>
        </head>
        <body>
          <h1>Home Theater AI Consultant</h1>
          <p style="color: #666; font-size: 14px;">
            Comprehensive Recommendation Report
          </p>

          <div class="section">
            <h2>Room Specifications</h2>
            <div class="info-grid">
              <div class="info-item">
                <strong>Dimensions:</strong><br/>
                ${roomData?.room_length || roomData?.length || 'N/A'}m ×
                ${roomData?.room_width || roomData?.width || 'N/A'}m ×
                ${roomData?.room_height || roomData?.height || 'N/A'}m
              </div>
              <div class="info-item">
                <strong>Volume:</strong><br/>
                ${((roomData?.room_length || roomData?.length || 0) *
                   (roomData?.room_width || roomData?.width || 0) *
                   (roomData?.room_height || roomData?.height || 0)).toFixed(1)} m³
              </div>
              <div class="info-item">
                <strong>Wall Material:</strong><br/>
                ${roomData?.wall_material || 'Not specified'}
              </div>
              <div class="info-item">
                <strong>Floor Material:</strong><br/>
                ${roomData?.floor_material || 'Not specified'}
              </div>
            </div>
          </div>

          <div class="section">
            <h2>Budget Allocation</h2>
            ${data?.budget_allocation?.breakdown ? `
              <table>
                <tr>
                  <th>Category</th>
                  <th>Amount</th>
                  <th>Percentage</th>
                </tr>
                ${Object.entries(data.budget_allocation.breakdown)
                  .map(([cat, amt]: [string, any]) => {
                    const percentage = ((amt / (data.budget_allocation?.total_budget || 1)) * 100).toFixed(1);
                    return `
                      <tr>
                        <td style="text-transform: capitalize;">${cat.replace(/_/g, ' ')}</td>
                        <td>$${amt.toLocaleString()}</td>
                        <td>${percentage}%</td>
                      </tr>
                    `;
                  })
                  .join('')}
                <tr style="font-weight: bold; background-color: #f0f0f0;">
                  <td>Total Budget</td>
                  <td colspan="2">$${(data.budget_allocation?.total_budget || 0).toLocaleString()}</td>
                </tr>
              </table>
            ` : '<p>Budget allocation not available</p>'}
          </div>

          <div class="section">
            <h2>Acoustic Analysis</h2>
            ${data?.room_analysis ? `
              <div class="highlight">
                <strong>Key Findings:</strong>
                <p>${typeof data.room_analysis === 'string'
                  ? data.room_analysis
                  : 'Acoustic analysis completed. See consultation details.'
                }</p>
              </div>
            ` : '<p>Acoustic analysis not available</p>'}
          </div>

          <div class="section">
            <h2>Recommended Products</h2>
            ${data?.products && data.products.length > 0 ? `
              <table>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Price</th>
                </tr>
                ${data.products
                  .map((p: any) => `
                    <tr>
                      <td>${p.name || p.product_name || 'Product'}</td>
                      <td>${p.category || 'N/A'}</td>
                      <td>$${(p.price || 0).toLocaleString()}</td>
                    </tr>
                  `)
                  .join('')}
              </table>
            ` : '<p>Product recommendations not available</p>'}
          </div>

          <div class="section">
            <h2>Installation Plan</h2>
            ${data?.installation_plan ? `
              <p>${typeof data.installation_plan === 'string'
                ? data.installation_plan
                : data.installation_plan.summary || 'Installation plan generated. See consultation details.'
              }</p>
              ${data.installation_plan.speaker_positions ? `
                <h3>Speaker Positions:</h3>
                <ul>
                  ${data.installation_plan.speaker_positions
                    .map((sp: any) => `<li>${sp.type}: Position (${sp.x?.toFixed(1)}, ${sp.y?.toFixed(1)})</li>`)
                    .join('')}
                </ul>
              ` : ''}
            ` : '<p>Installation plan not available</p>'}
          </div>

          <div class="section">
            <h2>Full Consultation Details</h2>
            <div style="white-space: pre-wrap; background-color: #f8f9fa; padding: 15px; border-radius: 4px; font-size: 13px;">
              ${data?.full_text || 'Consultation details not available'}
            </div>
          </div>

          <div class="footer">
            <p>
              <strong>Generated by Home Theater AI Consultant</strong><br/>
              ${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()}
            </p>
            <p style="font-size: 11px; margin-top: 10px;">
              This is an AI-generated recommendation. Please consult with a professional for final installation.
            </p>
          </div>
        </body>
      </html>
    `;

    // Open in new window for printing/saving as PDF
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(content);
      printWindow.document.close();

      // Wait for content to load before printing
      printWindow.onload = () => {
        printWindow.print();
      };
    } else {
      alert('Please allow pop-ups to export PDF');
    }
  };

  return (
    <button
      onClick={handleExportPDF}
      style={{
        padding: '12px 24px',
        backgroundColor: '#dc3545',
        color: 'white',
        border: 'none',
        borderRadius: '4px',
        cursor: 'pointer',
        fontSize: '16px',
        fontWeight: 'bold',
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
      }}
    >
      <span>📄</span>
      <span>Export PDF Report</span>
    </button>
  );
}
