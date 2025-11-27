interface BudgetAllocation {
  total_budget: number;
  breakdown: Record<string, number>;
}

interface Props {
  allocation: BudgetAllocation;
}

export function BudgetBreakdown({ allocation }: Props) {
  if (!allocation || !allocation.breakdown) {
    return (
      <div style={{ padding: '20px', textAlign: 'center', color: '#666' }}>
        No budget allocation available
      </div>
    );
  }

  const { total_budget, breakdown } = allocation;
  const categories = Object.keys(breakdown);
  const colors = ['#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4', '#ffeaa7', '#dfe6e9'];

  return (
    <div style={{ border: '1px solid #ccc', padding: '20px', borderRadius: '8px', backgroundColor: '#fff' }}>
      <h3 style={{ marginTop: 0, marginBottom: '20px' }}>
        Budget Allocation: ${total_budget.toLocaleString()}
      </h3>

      {/* Bar Chart */}
      <div style={{ marginTop: '20px' }}>
        {categories.map((category, idx) => {
          const amount = breakdown[category];
          const percentage = (amount / total_budget) * 100;

          return (
            <div key={category} style={{ marginBottom: '15px' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  marginBottom: '5px',
                  fontSize: '14px',
                }}
              >
                <span style={{ fontWeight: 'bold', textTransform: 'capitalize' }}>
                  {category.replace(/_/g, ' ')}
                </span>
                <span>
                  ${amount.toLocaleString()} ({percentage.toFixed(1)}%)
                </span>
              </div>
              <div
                style={{
                  width: '100%',
                  height: '30px',
                  backgroundColor: '#e0e0e0',
                  borderRadius: '4px',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: `${percentage}%`,
                    height: '100%',
                    backgroundColor: colors[idx % colors.length],
                    borderRadius: '4px',
                    transition: 'width 0.5s ease',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'flex-end',
                    paddingRight: '8px',
                    color: 'white',
                    fontWeight: 'bold',
                    fontSize: '12px',
                  }}
                >
                  {percentage > 10 && `${percentage.toFixed(0)}%`}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Summary Stats */}
      <div
        style={{
          marginTop: '20px',
          padding: '12px',
          backgroundColor: '#f8f9fa',
          borderRadius: '4px',
          fontSize: '14px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
          <span>Total Categories:</span>
          <strong>{categories.length}</strong>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span>Largest Allocation:</span>
          <strong>
            {categories.reduce((max, cat) =>
              breakdown[cat] > breakdown[max] ? cat : max
            ).replace(/_/g, ' ')}
          </strong>
        </div>
      </div>
    </div>
  );
}
