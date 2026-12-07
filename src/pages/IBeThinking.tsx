import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, ArrowLeft, ThumbsUp, ThumbsDown, Share2, Check, MessageSquare } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { usePageSEO } from '@/hooks/usePageSEO';
import { roomHandoffPath, type RoomStance } from '@/lib/roomHandoff';

const starterStatements = [
  { topic: 'Music', statement: 'Jimi Hendrix is the greatest guitarist of all time.', variant: 'thought-teal' },
  { topic: 'Sports', statement: 'College football playoffs should stay at 12 teams.', variant: 'thought-coral' },
  { topic: 'Life', statement: 'Experience teaches us more than school ever could.', variant: 'thought-gold' },
] as const;

export default function IBeThinking() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const sharedStatement = (params.get('statement') ?? '').trim();
  const sharedTopic = (params.get('topic') ?? '').trim();
  const validShared = sharedStatement.length > 0 && sharedStatement.length <= 1000 && sharedTopic.length <= 120;
  const [topic, setTopic] = useState('');
  const [statement, setStatement] = useState('');
  const [stance, setStance] = useState<RoomStance | null>(null);
  const [copied, setCopied] = useState(false);
  const [shareError, setShareError] = useState('');

  usePageSEO({ title: 'I Be Thinking | MiyTube', description: 'A statement. Your viewpoint. Take the conversation into The Room on MiyTube.', path: '/i-be-thinking' });

  const share = async () => {
    try {
      await navigator.clipboard.writeText(`https://miytube.com/i-be-thinking?${params.toString()}`);
      setCopied(true);
      setShareError('');
    } catch { setShareError('Could not copy the link. Please try again.'); }
  };

  return (
    <main className="thinking-page min-h-screen bg-thinking-paper text-foreground border-t-8 border-thinking-teal px-5 sm:px-10 py-6">
      <header className="flex items-center justify-between gap-4 border-b border-border pb-5 max-w-5xl mx-auto">
        <Link to="/" className="text-sm font-semibold text-muted-foreground hover:text-foreground inline-flex items-center gap-2"><ArrowLeft className="h-4 w-4" /> MiyTube</Link>
        <Button variant="ghost" className="text-foreground" asChild><Link to="/the-room"><MessageSquare className="mr-2 h-4 w-4" /> The Room</Link></Button>
      </header>
      <div className="max-w-3xl mx-auto py-10 sm:py-16">
        <h1 className="text-4xl sm:text-5xl font-serif font-bold leading-tight text-thinking-teal">I Be <span className="decoration-thinking-coral underline decoration-4 underline-offset-8">Thinking</span></h1>
        <p className="mt-5 text-lg leading-relaxed text-muted-foreground max-w-2xl">
          Got a hot take, a big question, or an unfiltered truth? Put it on the record.
          Choose Agree or Disagree, then step into The Room to make your case with Maya, your AI host.
        </p>
        {!validShared ? (
          <>
          <ol aria-label="From a thought to a conversation" className="mt-8 grid gap-0 border-y border-border py-6 sm:grid-cols-3">
            {[
              { title: 'Put it down', description: 'Write your statement on sports, music, culture, or life.', color: 'bg-thinking-teal-soft text-thinking-teal border-thinking-teal' },
              { title: 'Take a stand', description: 'Choose your side and share the statement link with friends.', color: 'bg-thinking-coral-soft text-thinking-coral border-thinking-coral' },
              { title: 'Enter The Room', description: 'Bring that exact debate to Maya and explore your viewpoint.', color: 'bg-thinking-gold-soft text-thinking-gold border-thinking-gold' },
            ].map((step, index) => (
              <li key={step.title} className={`flex items-start gap-3 sm:block p-5 border-t-4 ${step.color}`}>
                <span className="text-2xl font-serif font-bold shrink-0 sm:block sm:mb-2" aria-hidden="true">{index + 1}.</span>
                <div><h2 className="font-semibold text-lg">{step.title}</h2><p className="mt-1 text-sm leading-relaxed text-foreground">{step.description}</p></div>
              </li>
            ))}
          </ol>
          <form className="mt-10 space-y-6" onSubmit={(event) => {
            event.preventDefault();
            if (!statement.trim()) return;
            setStance(null);
            setCopied(false);
            setParams({ topic: topic.trim(), statement: statement.trim() });
          }}>
            <div className="space-y-2"><label htmlFor="thought-topic" className="font-semibold">Topic</label><Input id="thought-topic" value={topic} onChange={event => setTopic(event.target.value)} maxLength={120} /></div>
            <div className="space-y-2"><label htmlFor="thought-statement" className="font-semibold">Your statement</label><Textarea id="thought-statement" value={statement} onChange={event => setStatement(event.target.value)} maxLength={1000} required className="min-h-44 text-lg leading-relaxed" /><p className="text-sm text-muted-foreground text-right">{statement.length} / 1,000</p></div>
            <Button type="submit" disabled={!statement.trim()} className="min-h-12 text-base">Preview statement <ArrowRight className="ml-2 h-4 w-4" /></Button>
          </form>
          <section aria-labelledby="starter-heading" className="mt-8 border-t border-border pt-6">
            <h2 id="starter-heading" className="text-sm font-semibold text-muted-foreground">A thought to get you started</h2>
            <div className="mt-3 flex flex-col gap-2">
              {starterStatements.map(starter => (
                <Button key={starter.topic} variant={starter.variant} className="h-auto min-h-12 justify-start whitespace-normal text-left py-3 px-3" onClick={() => {
                  setTopic(starter.topic);
                  setStatement(starter.statement);
                  setStance(null);
                  setCopied(false);
                  setShareError('');
                  setParams({ topic: starter.topic, statement: starter.statement });
                }}>
                  <ArrowRight className="mr-3 h-4 w-4 shrink-0" />
                  <span className="leading-relaxed">{starter.statement}</span>
                </Button>
              ))}
            </div>
          </section>
          </>
        ) : (
          <section className="mt-10" aria-label="Statement">
            {sharedTopic && <p className="text-sm font-semibold text-primary mb-5 break-words">{sharedTopic}</p>}
            <blockquote className="font-serif text-3xl sm:text-4xl leading-snug break-words whitespace-pre-wrap border-l-4 border-primary pl-5">{sharedStatement}</blockquote>
            <div className="grid grid-cols-2 gap-3 mt-10" role="group" aria-label="Your viewpoint">
              <Button variant="thought-teal" onClick={() => setStance('agree')} aria-pressed={stance === 'agree'} className="h-14 text-base aria-pressed:ring-2 aria-pressed:ring-thinking-teal"><ThumbsUp className="mr-2 h-5 w-5" /> Agree</Button>
              <Button variant="thought-coral" onClick={() => setStance('disagree')} aria-pressed={stance === 'disagree'} className="h-14 text-base aria-pressed:ring-2 aria-pressed:ring-thinking-coral"><ThumbsDown className="mr-2 h-5 w-5" /> Disagree</Button>
            </div>
            {stance && <div className="mt-8 border-t border-border pt-6" aria-live="polite">
              <p className="text-lg mb-4">{stance === 'agree' ? 'Add your voice. What makes the case?' : 'See it differently? Make your case.'}</p>
              <Button className="min-h-12 text-base w-full sm:w-auto" onClick={() => navigate(roomHandoffPath({ topic: sharedTopic || sharedStatement.slice(0, 120), statement: sharedStatement, stance }))}>Step Into The Room <ArrowRight className="ml-2 h-4 w-4" /></Button>
            </div>}
            <div className="flex flex-wrap gap-3 mt-8 border-t border-border pt-5">
              <Button variant="ghost" onClick={share}>{copied ? <Check className="mr-2 h-4 w-4" /> : <Share2 className="mr-2 h-4 w-4" />}{copied ? 'Link copied' : 'Copy statement link'}</Button>
              <Button variant="ghost" onClick={() => { setParams({}); setStance(null); setShareError(''); }}>New statement</Button>
            </div>
            {shareError && <p role="alert" className="text-destructive mt-3">{shareError}</p>}
          </section>
        )}
      </div>
    </main>
  );
}