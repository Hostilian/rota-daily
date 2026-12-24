// The farm verbs the voice screen knows. English: base, he/she form, past. Portuguese (without accents): infinitive, he/she form, instruction, "I did", "he/she did".
const TABLE = `
check checks checked | verificar verifica verifique verifiquei verificou
clean cleans cleaned | limpar limpa limpe limpei limpou
repair repairs repaired | reparar repara repare reparei reparou
fix fixes fixed | arranjar arranja arranje arranjei arranjou
replace replaces replaced | trocar troca troque troquei trocou
mow mows mowed | cortar corta corte cortei cortou
spray sprays sprayed | pulverizar pulveriza pulverize pulverizei pulverizou
open opens opened | abrir abre abra abri abriu
close closes closed | fechar fecha feche fechei fechou
photograph photographs photographed | fotografar fotografa fotografe fotografei fotografou
take takes took | tirar tira tire tirei tirou
send sends sent | enviar envia envie enviei enviou
call calls called | ligar liga ligue liguei ligou
ask asks asked | pedir pede peca pedi pediu
measure measures measured | medir mede meca medi mediu
collect collects collected | recolher recolhe recolha recolhi recolheu
finish finishes finished | terminar termina termine terminei terminou
look looks looked | procurar procura procure procurei procurou
inspect inspects inspected | inspecionar inspeciona inspecione inspecionei inspecionou
bring brings brought | levar leva leve levei levou
put puts put | colocar coloca coloque coloquei colocou
start starts started | comecar comeca comece comecei comecou
record records recorded | registar regista registe registei registou
install installs installed | instalar instala instale instalei instalou
change changes changed | mudar muda mude mudei mudou
wash washes washed | lavar lava lave lavei lavou
confirm confirms confirmed | confirmar confirma confirme confirmei confirmou
paint paints painted | pintar pinta pinte pintei pintou
move moves moved | mover move mova movi moveu
get gets got | obter obtem obtenha obtive obteve
`;

export type VerbForm = { verb: number; past: boolean; base: string };
const PT_ACCENTS: Record<string, string> = { comecar: 'começar' };

const FORMS = new Map<string, VerbForm>();
TABLE.trim().split('\n').forEach((row, verb) => {
  const [en, pt] = row.split('|').map(side => side.trim().split(' '));
  const add = (words: string[], past: boolean, base: string) => words.forEach(w => FORMS.has(w) || FORMS.set(w, { verb, past, base }));
  add(en.slice(0, 2), false, en[0]);
  add(en.slice(2), true, en[0]);
  const infinitive = PT_ACCENTS[pt[0]] ?? pt[0];
  add(pt.slice(0, 3), false, infinitive);
  add(pt.slice(3), true, infinitive);
});

export const verbForm = (word: string): VerbForm | undefined => FORMS.get(word);
