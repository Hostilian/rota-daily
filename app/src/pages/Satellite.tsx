import type { ReactNode } from 'react';
import { ArrowDownRight, ArrowUpRight, BadgeCheck, Equal, Info, TreeDeciduous } from 'lucide-react';
import { Link } from 'react-router';
import LiveSatellite from '@/components/LiveSatellite';
import Page from '@/components/Page';
import { isLive } from '@/lib/live';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useLang } from '@/i18n';
import { currentCover } from '@/lib/analysis';
import { useStore } from '@/storeContext';

// What satellites tell about the land, in farm words. The limits and test figures come from rota-unica-rd
// (docs/swarm4/PRODUCT-OUTPUTS.md and PRODUCT-LEDGER.md; tree age: docs/swarm6/LEDGER.md). Every farm value here is invented.
const COVER_RANGE = 17; // points either way

const YEARLY: Record<string, 'greener' | 'same' | 'less'> = { 'B-01': 'same', 'B-02': 'greener', 'B-03': 'same', 'B-04': 'less' };
const YEARLY_LOOK = {
  greener: { icon: ArrowUpRight, text: 'Greener than last year', className: 'bg-emerald-100 text-emerald-900' },
  same: { icon: Equal, text: 'No clear change', className: 'bg-muted text-muted-foreground' },
  less: { icon: ArrowDownRight, text: 'Less green than last year', className: 'bg-amber-100 text-amber-900' },
};

const TREE_AGE: Record<string, number> = { 'B-01': 9, 'B-02': 7, 'B-03': 12, 'B-04': 3 }; // years

const PH = { from: 4, to: 9, acidBelow: 6, here: 6.8 };
const CARBON = { max: 15, here: 9, error: 2.1 };

const share = (value: number, from: number, to: number) => `${((value - from) / (to - from)) * 100}%`;

export default function Satellite() {
  const { t, locale } = useLang();
  const { state } = useStore();
  const number = (n: number) => n.toLocaleString(locale);
  const proof = [
    { value: t('9 of 10'), text: t('changes confirmed by a second satellite') },
    { value: t('18 of 20'), text: t('fields fell inside the range we gave') },
    { value: number(173), text: t('measuring towers on five continents checked plant growth') },
    { value: number(18983), text: t('soil samples across Europe checked soil pH') },
  ];
  return (
    <Page title={t('Satellite and soil')}>
      <Link to="/blocks" className="mb-4 inline-flex min-h-11 items-center gap-2 font-medium text-emerald-800 underline underline-offset-4">← {t('Blocks from above')}</Link>
      <section className="rounded-2xl bg-gradient-to-br from-emerald-950 via-emerald-900 to-emerald-700 p-6 text-white md:p-10">
        <h2 className="max-w-xl text-3xl font-semibold tracking-tight text-balance md:text-5xl">{t('What to go and check, from the satellite')}</h2>
        <p className="mt-3 max-w-xl text-base text-emerald-100 md:text-lg">{t('The free satellite images show which blocks changed or look weaker. Walk those first; what you see there tells you why.')}</p>
        <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-6 md:grid-cols-4">
          {proof.map(p => (
            <div key={p.text} className="flex flex-col-reverse justify-end border-t border-white/25 pt-3">
              <dt className="text-sm text-emerald-100">{p.text}</dt>
              <dd className="text-3xl font-semibold tabular-nums">{p.value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-6 text-sm text-emerald-200">{isLive() ? t('The test results are real. Values for your own orchards appear here once they are worked out.') : t('In development. The test results are real, the field values below are examples.')}</p>
      </section>

      <LiveSatellite />

      <Group title={t('Field by field')}>
        <Topic
          wide
          title={t('How green is each field?')}
          about={t('Share of the ground that was green, from spring to early summer')}
          proof={<Dots filled={18} of={20} text={t('We checked 20 fields against an aerial survey. In 18 of them the survey value was inside the pale bar.')} />}
          note={t('Grass between the rows counts as green. When two pale bars overlap, treat the fields as equal.')}
          details={t('Compared with an aerial survey on 20 fields of one farm, each field left out while the method learned: agreement 0.95 (1 is perfect, range 0.89 to 0.98), typical error 8 points. The pale bar is 17 points either way, tested as a 90% range. Next come a second farm and another season.')}
        >
          {isLive() ? <p className="text-muted-foreground">{t('Not worked out for your orchards yet.')}</p> : <>
          <ul className="grid gap-x-10 gap-y-5 md:grid-cols-2">
            {state.blocks.map(b => {
              const pct = currentCover(b)!;
              const [low, high] = [pct - COVER_RANGE, pct + COVER_RANGE];
              return (
                <li key={b.id}>
                  <div className="mb-2 flex items-baseline justify-between"><span className="font-medium">{b.name}</span><span className="text-2xl font-semibold tabular-nums">{pct}%</span></div>
                  <Scale label={t('{name}: {pct}% green, likely between {low}% and {high}%', { name: b.name, pct, low, high })}>
                    <span className="absolute inset-y-0 rounded-full bg-emerald-300" style={{ left: `${low}%`, width: `${high - low}%` }} />
                    <Marker left={`${pct}%`} />
                  </Scale>
                  <p className="mt-2 text-sm text-muted-foreground">{t('likely {low} to {high}%', { low, high })}</p>
                </li>
              );
            })}
          </ul>
          </>}
        </Topic>

        <Topic
          title={t('What changed since last summer?')}
          about={t('Each field against the same months one year before')}
          proof={<Dots filled={9} of={10} text={t('A second satellite confirmed 9 of 10 changes. The method found 8 or 9 of every 10 changes that satellite saw.')} />}
          note={t('It shows where to look, and your visit tells you why. For clear changes, in fields of 3 hectares or more.')}
          details={t('Two satellite systems compared on 288 squares of public cropland: it found 85% of the changes (80 to 90%), and 90% of its reports were confirmed (85 to 95%). A change counts from 0.10 on the greenness index (NDVI). Next comes a comparison with farm records.')}
        >
          {isLive() ? <p className="text-muted-foreground">{t('Not worked out for your orchards yet.')}</p> : <>
          <ul className="flex flex-col divide-y">
            {state.blocks.map(b => {
              const { icon: Icon, text, className } = YEARLY_LOOK[YEARLY[b.id]];
              return (
                <li key={b.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <span className={`flex size-10 shrink-0 items-center justify-center rounded-full ${className}`}><Icon className="size-5" /></span>
                  <span><span className="block font-medium">{b.name}</span><span className="text-sm text-muted-foreground">{t(text)}</span></span>
                </li>
              );
            })}
          </ul>
          </>}
        </Topic>

        <Topic
          title={t('How old are the trees?')}
          about={t('Read from how the orchard looks from above, without the planting date')}
          proof={<p>{t('In 11 orchards we compared it with the planting records, and the two agreed well.')}</p>}
          note={t('An early result. More orchards will tell us how many years it can be off.')}
          details={t('11 orchards of one farm, 26 yearly values, each orchard left out while the method learned. Agreement 0.82 (1 is perfect).')}
        >
          {isLive() ? <p className="text-muted-foreground">{t('Not worked out for your orchards yet.')}</p> : <>
          <ul className="grid h-full grid-cols-4 content-center items-end gap-2">
            {state.blocks.map(b => (
              <li key={b.id} className="flex flex-col items-center text-center">
                <TreeDeciduous aria-hidden className="text-emerald-700" strokeWidth={1.5} style={{ width: `${28 + TREE_AGE[b.id] * 6}%`, height: 'auto' }} />
                <span className="mt-1 text-2xl font-semibold tabular-nums">{TREE_AGE[b.id]}</span>
                <span className="text-sm text-muted-foreground">{t('years')}</span>
                <span className="mt-1 text-sm font-medium">{b.name}</span>
              </li>
            ))}
          </ul>
          </>}
        </Topic>

        <Topic
          title={t('Can we tell if a treatment worked?')}
          about={t('How small a change a trial could show, from free satellite images')}
          proof={<p>{t('On 15 orchards, plots picked from the image of the year before showed a 5.5% change that could be seen, against 18.5% for random plots. A placebo check.')}</p>}
          note={t('Not a result for any product. It shows how small a change can be seen.')}
          details={t('Placebo checks on 15 farm orchards, summers 2025 and 2026. The rule: a trial must see a change of 10% or less. Random plots: 18.5%. Plots picked from the image of the year before: 5.5%, with about 5% false alarms. Harvest trials: 16 pairs of whole rows found a 6.9% yield change in a pistachio orchard dataset, with 5.4% false alarms. Eight pairs missed the rule. Data: Sentinel-2 satellite images and the farm orchard outlines, 2025 and 2026. Harvest weights: a public pistachio dataset (Noble et al. 2018).')}
        >
          <p className="text-3xl font-semibold">5.5%</p>
          <p className="mb-5 text-muted-foreground">{t('smallest visible change with chosen plots, against 18.5% with random plots')}</p>
        </Topic>
      </Group>

      <Group title={t('The land around the farm')}>
        <Topic
          title={t('Is the soil here usually acid?')}
          about={t('Soil pH of the region')}
          proof={<Dots filled={9} of={10} text={t('Shown one acid soil and one that is not, it picks the acid one 9 times out of 10.')} />}
          note={<>{t('A guide for the region, not yet with an error range in pH.')} <Link to="/samples" className="font-medium text-emerald-800 underline underline-offset-4">{t('For your own field, the soil sample knows best.')}</Link></>}
          details={t('Tested on 18,983 soil points in Europe. Agreement with the lab pH (1 is perfect): 0.84 (0.82 to 0.85), and 0.79 (0.72 to 0.84) in a stricter test. Telling acid soil from the rest (AUC, 1 is perfect): 0.911 (0.900 to 0.921).')}
        >
          {isLive() ? <p className="text-muted-foreground">{t('Not worked out for your orchards yet.')}</p> : <>
          <p className="text-3xl font-semibold">pH {number(PH.here)}</p>
          <p className="mb-5 text-muted-foreground">{t('Usual for the region. Acid soil is less likely here than in most places.')}</p>
          <Scale label={t('Usually around pH {ph}', { ph: number(PH.here) })}>
            <span className="absolute inset-y-0 left-0 rounded-l-full bg-amber-300" style={{ width: share(PH.acidBelow, PH.from, PH.to) }} />
            <Marker left={share(PH.here, PH.from, PH.to)} />
          </Scale>
          <div className="mt-2 flex justify-between text-sm text-muted-foreground"><span>{t('Acid, below pH 6')}</span><span>{t('Not acid')}</span></div>
          </>}
        </Topic>

        <Topic
          title={t('How well were plants growing?')}
          about={t('Carbon the plants took from the air on the days around the image')}
          proof={<p>{t('Checked against 173 measuring towers on the ground, and close to what they recorded. The pale bar is the typical error.')}</p>}
          note={t('It describes the area on those days. It is not a forecast, or a value for one farm.')}
          details={t('Agreement with the towers (1 is perfect): 0.87 (0.84 to 0.90) on 74 towers in Europe, Asia and Australia, and 0.89 (0.86 to 0.92) on 99 towers, nearly all in the Americas, that the method had never seen. Typical error: 2.1 and 1.9 g of carbon per m² per day.')}
        >
          {isLive() ? <p className="text-muted-foreground">{t('Not worked out for your orchards yet.')}</p> : <>
          <p className="text-3xl font-semibold">{t('{g} g of carbon', { g: CARBON.here })}</p>
          <p className="mb-5 text-muted-foreground">{t('taken in by each square metre, each day')}</p>
          <Scale label={t('About {g} g of carbon per m² per day', { g: CARBON.here })}>
            <span className="absolute inset-y-0 rounded-full bg-emerald-300" style={{ left: share(CARBON.here - CARBON.error, 0, CARBON.max), width: share(2 * CARBON.error, 0, CARBON.max) }} />
            <Marker left={share(CARBON.here, 0, CARBON.max)} />
          </Scale>
          <div className="mt-2 flex justify-between text-sm text-muted-foreground"><span>{t('Hardly growing')}</span><span>{t('Growing fast')}</span></div>
          </>}
        </Topic>

        <Topic
          title={t('Clay and water stress: a lead, not a pass')}
          about={t('Results between 0.65 and 0.8, below the pass mark of 0.8')}
          proof={<p>{t('Clay in European topsoil: 0.69 on public soil samples the model never saw. Water stress from satellite: 0.72 on the main towers, but 0.59 on a second set of American towers.')}</p>}
          note={t('Leads, not passes. Both are below the pass mark of 0.8, so they are not for sale.')}
          details={t('Agreement (correlation, 1 is perfect) on areas the model had not seen. Clay: 0.69 on public European soil samples. Water stress: 0.72 on the main set of measuring towers, and 0.59 on a second set of American towers. The pass mark is 0.8.')}
        >
          <p className="text-3xl font-semibold">0.69</p>
          <p className="mb-5 text-muted-foreground">{t('clay, correlation on unseen areas')}</p>
        </Topic>
        <Topic
          title={t('Does picking plots work in other crops?')}
          about={t('Six crops on 150 California fields, from free satellite images')}
          proof={<p>{t('Plots picked from the image of the year before showed a smallest visible change of 1.2 to 4.5%, against 3.8 to 8.0% for random plots. A placebo check on Sentinel-2 images.')}</p>}
          note={t('Not a product effect. It shows how small a change can be seen in each crop.')}
          details={t('Sixteen pairs of plots per field, 25 mature fields per crop: almond, walnut, pistachio, citrus, olive and vines. Rule: a change of 10% or less must be visible, with false alarms at 7% or less. Random plots: 3.8 to 8.0%. Picked plots: 1.2 to 4.5%. Data: Sentinel-2 satellite images for 2024 and 2025, and California crop mapping outlines.')}
        >
          <p className="text-3xl font-semibold">1.2 to 4.5%</p>
          <p className="mb-5 text-muted-foreground">{t('smallest visible change with chosen plots, in six crops')}</p>
        </Topic>
      </Group>
    </Page>

  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-xl font-semibold">{title}</h2>
      <div className="grid gap-4 md:grid-cols-2">{children}</div>
    </section>
  );
}

type TopicProps = { title: string; about: string; proof: ReactNode; note: ReactNode; details: string; wide?: boolean; children: ReactNode };

function Topic({ title, about, proof, note, details, wide, children }: TopicProps) {
  const { t } = useLang();
  return (
    <Card className={wide ? 'md:col-span-2' : ''}>
      <CardHeader>
        <CardTitle className="text-lg">{title}</CardTitle>
        <CardDescription>{about}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-5">
        <div className="flex-1">{children}</div>
        <div className="rounded-lg bg-emerald-50 p-4 text-sm text-emerald-950">
          <h3 className="mb-2 flex items-center gap-1.5 font-semibold"><BadgeCheck className="size-4 text-emerald-700" /> {t('Tested')}</h3>
          {proof}
        </div>
        <p className="flex gap-2 text-sm text-muted-foreground"><Info className="mt-0.5 size-4 shrink-0" /><span>{note}</span></p>
        <details className="border-t pt-3 text-sm">
          <summary className="cursor-pointer py-1 text-muted-foreground">{t('The test in numbers')}</summary>
          <p className="mt-2 text-muted-foreground">{details}</p>
        </details>
      </CardContent>
    </Card>
  );
}

const Scale = ({ label, children }: { label: string; children: ReactNode }) => (
  <div role="img" aria-label={label} className="relative h-4 rounded-full bg-muted">{children}</div>
);

const Marker = ({ left }: { left: string }) => <span className="absolute -inset-y-1 w-1.5 -translate-x-1/2 rounded-full bg-emerald-900 ring-2 ring-background" style={{ left }} />;

const Dots = ({ filled, of, text }: { filled: number; of: number; text: string }) => (
  <>
    <div aria-hidden className="mb-2 flex flex-wrap gap-1">
      {Array.from({ length: of }, (_, i) => <span key={i} className={`size-3 rounded-full ${i < filled ? 'bg-emerald-700' : 'border-2 border-amber-600'}`} />)}
    </div>
    <p>{text}</p>
  </>
);
