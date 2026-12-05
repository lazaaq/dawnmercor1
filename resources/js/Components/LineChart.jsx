import { CategoryScale, Chart, Filler, LinearScale, LineElement, PointElement, Tooltip } from 'chart.js';
import { Line } from 'react-chartjs-2';

Chart.register(CategoryScale, LinearScale, PointElement, LineElement, Filler, Tooltip);

export default function LineChart({ labels, values }) {
    return (
        <Line
            data={{
                labels,
                datasets: [
                    {
                        label: 'Nilai',
                        data: values,
                        borderColor: '#2A8AC9',
                        backgroundColor: 'rgba(42,138,201,0.12)',
                        pointBackgroundColor: '#2A8AC9',
                        pointRadius: 5,
                        tension: 0.35,
                        fill: true,
                    },
                ],
            }}
            options={{
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                    y: { min: 0, max: 100, grid: { color: '#eef2f7' }, ticks: { stepSize: 20 } },
                    x: { grid: { display: false }, ticks: { maxRotation: 0, autoSkip: true } },
                },
            }}
        />
    );
}
