import { useState } from 'react';
import { Chart as ChartJS, BarElement, CategoryScale, Legend, LinearScale, Tooltip } from 'chart.js';
import { Bar } from 'react-chartjs-2';
import { IonButton, IonCheckbox, IonInput, IonItem, IonLabel, IonList, IonSegment, IonSegmentButton, IonNote } from '@ionic/react';
import Shell from '../components/Shell';
import { useStore } from '../storeContext';
import { buildFridayReport } from '../lib/analysis';
import { isoDayOffset, isoToday } from '../lib/dates';
import type { Goal } from '../types';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

export default function Reports() {
  const { state, dispatch } = useStore();
  const [view, setView] = useState<'friday' | 'monday'>('friday');
  const [goalText, setGoalText] = useState('');
  const [goalDue, setGoalDue] = useState(isoDayOffset(isoToday(), 7));
  const today = isoToday();
  const weekFrom = isoDayOffset(today, -6);
  const report = buildFridayReport(state, weekFrom, today);

  const addGoal = () => {
    if (!goalText.trim()) return;
    const goal: Goal = { id: crypto.randomUUID(), text: goalText.trim(), ownerId: state.me, due: goalDue, done: false, source: 'manual' };
    dispatch({ type: 'goal/add', goal });
    setGoalText('');
  };

  return (
    <Shell title="Reports and goals">
      <IonSegment value={view} onIonChange={e => setView(e.detail.value as 'friday' | 'monday')}>
        <IonSegmentButton value="friday"><IonLabel>Friday report</IonLabel></IonSegmentButton>
        <IonSegmentButton value="monday"><IonLabel>Monday goals</IonLabel></IonSegmentButton>
      </IonSegment>

      {view === 'friday' && (
        <>
          <p>Week {weekFrom} to {today}. Built from checklists, uploads, alerts and satellite cover. Workers report to the coordinator; the coordinator passes this on to the owner.</p>
          <pre className="report">{report}</pre>
          <IonButton expand="block" onClick={() => navigator.clipboard.writeText(report)}>Copy report text</IonButton>
        </>
      )}

      {view === 'monday' && (
        <>
          <h3>Goals completed per week (demo)</h3>
          <Bar
            data={{
              labels: state.weeklyGoalHistory.map(w => w.week),
              datasets: [{ label: 'Goals done (%)', data: state.weeklyGoalHistory.map(w => w.percent), backgroundColor: '#2e7d32' }],
            }}
            options={{ scales: { y: { min: 0, max: 100 } } }}
          />
          <IonList inset>
            {state.goals.map(g => (
              <IonItem key={g.id}>
                <IonCheckbox slot="start" checked={g.done} onIonChange={() => dispatch({ type: 'goal/toggle', id: g.id })} />
                <IonLabel className="ion-text-wrap">
                  <h2>{g.text}</h2>
                  <p>{state.people.find(p => p.id === g.ownerId)?.name} · due {g.due}</p>
                </IonLabel>
                <IonNote slot="end">{g.source === 'voice' ? 'voice' : 'manual'}</IonNote>
              </IonItem>
            ))}
          </IonList>
          <h3>Add a goal (demo)</h3>
          <IonList inset>
            <IonItem><IonInput label="Goal" value={goalText} onIonInput={e => setGoalText(e.detail.value ?? '')} /></IonItem>
            <IonItem><IonInput label="Due" type="date" value={goalDue} onIonInput={e => setGoalDue(e.detail.value ?? goalDue)} /></IonItem>
          </IonList>
          <IonButton expand="block" onClick={addGoal}>Add goal</IonButton>
        </>
      )}
    </Shell>
  );
}
