import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, ArrowLeft, ThumbsUp, ThumbsDown, Share2, Check, MessageSquare } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { usePageSEO } from '@/hooks/usePageSEO';
import { roomHandoffPath, type RoomStance } from '@/lib/roomHandoff';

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
    <main className="min-h-screen bg-background text-foreground px-5 sm:px-10 py-6">
      <header className="flex items-center justify-between gap-4 border-b border-border pb-5 max-w-5xl mx-auto">
        <Link to="/" className="text-sm font-semibold text-muted-foreground hover:text-foreground inline-flex items-center gap-2"><ArrowLeft className="h-4 w-4" /> MiyTube</Link>
        <Button variant="ghost" asChild><Link to="/the-room"><MessageSquare className="mr-2 h-4 w-4" /> The Room</Link></Button>
      </header>
      <div className="max-w-3xl mx-auto py-10 sm:py-16">
        <h1 className="text-4xl sm:text-5xl font-serif font-bold leading-tight">I Be Thinking</h1>
        {!validShared ? (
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
        ) : (
          <section className="mt-10" aria-label="Statement">
            {sharedTopic && <p className="text-sm font-semibold text-primary mb-5 break-words">{sharedTopic}</p>}
            <blockquote className="font-serif text-3xl sm:text-4xl leading-snug break-words whitespace-pre-wrap border-l-4 border-primary pl-5">{sharedStatement}</blockquote>
            <div className="grid grid-cols-2 gap-3 mt-10" role="group" aria-label="Your viewpoint">
              <Button variant={stance === 'agree' ? 'default' : 'outline'} onClick={() => setStance('agree')} aria-pressed={stance === 'agree'} className="h-14 text-base"><ThumbsUp className="mr-2 h-5 w-5" /> Agree</Button>
              <Button variant={stance === 'disagree' ? 'destructive' : 'outline'} onClick={() => setStance('disagree')} aria-pressed={stance === 'disagree'} className="h-14 text-base"><ThumbsDown className="mr-2 h-5 w-5" /> Disagree</Button>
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