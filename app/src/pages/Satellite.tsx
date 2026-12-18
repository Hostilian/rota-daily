import { Chart as ChartJS, CategoryScale, Legend, LineElement, LinearScale, PointElement, Tooltip } from 'chart.js';
import { Line } from 'react-chartjs-2';
import { IonChip, IonItem, IonLabel, IonList } from '@ionic/react';
import Shell from '../components/Shell';
import { useStore } from '../storeContext';
import { coverChange, currentCover, isChanging, CHANGE_THRESHOLD } from '../lib/analysis';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend);

const COLOURS = ['#2e7d32', '#1565c0', '#ef6c00', '#6a1b9a'];

export default function Satellite() {
  const { state } = useStore();
  const chart = {
    labels: state.snapshotDates,
    datasets: state.blocks.map((b, i) => ({
      label: b.name,
      data: b.cover,
      borderColor: COLOURS[i % COLOURS.length],
      backgroundColor: COLOURS[i % COLOURS.length],
    })),
  };
  return (
    <Shell title="Satellite review" back>
      <p>Green cover (%) per block, one snapshot every 5 days (demo values). Newest cloud-free image: {state.newestCloudFree}.</p>
      <Line data={chart} options={{ responsive: true, scales: { y: { min: 30, max: 80 } } }} />
      <IonList inset>
        {state.blocks.map(b => (
          <IonItem key={b.id}>
            <IonLabel>
              <h2>{b.name}</h2>
              <p>Now {currentCover(b) ?? 'n/a'}% · change {coverChange(b) ?? 'n/a'} pts · history {b.cover.join(', ') || 'none'}</p>
            </IonLabel>
            {isChanging(b) && <IonChip color="warning">changing ≥{CHANGE_THRESHOLD} pts</IonChip>}
          </IonItem>
        ))}
      </IonList>
      <p>A change flag says where the cover moved. It does not say why.</p>
    </Shell>
  );
}
