import { Navbar } from '@/components/Navbar'
import { Footer } from '@/components/Footer'
import { HudPanel, CircuitLine, MechEye, ChevronRight } from '@/components/ui/hud'

export default function DocsPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      
      <main className="flex-1 py-8 px-4">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="flex items-center gap-4 mb-8">
            <CircuitLine className="flex-1" />
            <h1 className="font-display text-xl md:text-2xl uppercase tracking-[0.15em] text-foreground">
              Documentation
            </h1>
            <CircuitLine className="flex-1" />
          </div>

          {/* What is Buidlr */}
          <HudPanel className="p-6 mb-6">
            <h2 className="font-display text-lg uppercase tracking-widest text-primary mb-4">
              What is Buidlr?
            </h2>
            <p className="text-foreground/80 leading-relaxed">
              Buidlr is a chat-based AI app builder. Describe what you want to build in natural 
              language, and our AI will generate the code in real-time. Watch as files appear 
              in your chat, and see your app come to life in the live preview. It{"'"}s like having 
              a senior developer pair-programming with you, except they write all the code.
            </p>
          </HudPanel>

          {/* How it works */}
          <HudPanel className="p-6 mb-6">
            <h2 className="font-display text-lg uppercase tracking-widest text-primary mb-6">
              How It Works
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <StepCard 
                number={1} 
                title="Connect" 
                description="Sign in with your wallet, email, or social account"
              />
              <StepCard 
                number={2} 
                title="Describe" 
                description="Tell the AI what you want to build in plain English"
              />
              <StepCard 
                number={3} 
                title="Generate" 
                description="Watch as AI writes code and creates files in real-time"
              />
              <StepCard 
                number={4} 
                title="Deploy" 
                description="Preview your app live and deploy when ready"
              />
            </div>
          </HudPanel>

          {/* Pricing */}
          <HudPanel className="p-6 mb-6">
            <h2 className="font-display text-lg uppercase tracking-widest text-primary mb-4">
              Pricing
            </h2>
            
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-muted/30 border border-border">
                <div>
                  <h3 className="font-semibold text-foreground">Use Your Own API Key</h3>
                  <p className="text-sm text-muted-foreground">Bring your own OpenAI, Anthropic, or other provider key</p>
                </div>
                <span className="font-display text-2xl text-primary">Free</span>
              </div>
              
              <div className="flex items-center justify-between p-4 bg-muted/30 border border-border">
                <div>
                  <h3 className="font-semibold text-foreground">Buidlr AI Credits</h3>
                  <p className="text-sm text-muted-foreground">Pay-as-you-go with our hosted AI infrastructure</p>
                </div>
                <div className="text-right">
                  <span className="font-display text-xl text-foreground">0.01 ETH</span>
                  <span className="text-muted-foreground"> = 1,000 credits</span>
                </div>
              </div>
            </div>

            <p className="text-xs text-muted-foreground mt-4">
              Credit costs vary by model. Claude Sonnet uses ~2.5 credits per message on average.
            </p>
          </HudPanel>

          {/* FAQ */}
          <HudPanel className="p-6 mb-6">
            <h2 className="font-display text-lg uppercase tracking-widest text-primary mb-4">
              FAQ
            </h2>
            
            <div className="space-y-4">
              <FAQItem 
                question="What can I build with Buidlr?"
                answer="Almost anything! Landing pages, web apps, dashboards, games, APIs, and more. The AI can generate React, Next.js, HTML/CSS, and other web technologies."
              />
              <FAQItem 
                question="Do I need to know how to code?"
                answer="No! Just describe what you want in plain English. The AI handles all the code. However, knowing some basics can help you give better instructions."
              />
              <FAQItem 
                question="Can I export my code?"
                answer="Yes! All code is yours. You can download the full project, push to GitHub, or deploy directly to your own hosting."
              />
              <FAQItem 
                question="What AI providers are supported?"
                answer="We support Anthropic (Claude), OpenAI (GPT-4), Google (Gemini), and more. You can use our hosted infrastructure or bring your own API keys."
              />
            </div>
          </HudPanel>

          {/* Supported Providers */}
          <HudPanel className="p-6">
            <h2 className="font-display text-lg uppercase tracking-widest text-primary mb-4">
              Supported AI Providers
            </h2>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <ProviderCard name="Anthropic" models={['Claude Sonnet', 'Claude Opus']} />
              <ProviderCard name="OpenAI" models={['GPT-4', 'GPT-4 Turbo']} />
              <ProviderCard name="Google" models={['Gemini Pro', 'Gemini Ultra']} />
              <ProviderCard name="Groq" models={['Llama 3', 'Mixtral']} />
            </div>
          </HudPanel>
        </div>
      </main>

      <Footer />
    </div>
  )
}

function StepCard({ number, title, description }: { number: number; title: string; description: string }) {
  return (
    <div className="relative">
      <div className="text-center p-4">
        <div className="w-12 h-12 mx-auto mb-3 flex items-center justify-center bg-primary/10 text-primary font-display text-xl">
          {number}
        </div>
        <h3 className="font-display text-sm uppercase tracking-widest text-foreground mb-1">
          {title}
        </h3>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      {number < 4 && (
        <div className="hidden md:block absolute top-1/2 -right-2 transform -translate-y-1/2">
          <ChevronRight className="text-primary/30" />
        </div>
      )}
    </div>
  )
}

function FAQItem({ question, answer }: { question: string; answer: string }) {
  return (
    <details className="group">
      <summary className="flex items-center justify-between cursor-pointer p-4 bg-muted/30 hover:bg-muted/50 transition-colors list-none">
        <span className="font-medium text-foreground">{question}</span>
        <ChevronRight className="text-muted-foreground group-open:rotate-90 transition-transform" />
      </summary>
      <div className="p-4 text-sm text-foreground/80 border-t border-border">
        {answer}
      </div>
    </details>
  )
}

function ProviderCard({ name, models }: { name: string; models: string[] }) {
  return (
    <div className="p-4 bg-muted/30 border border-border text-center">
      <h3 className="font-display text-sm uppercase tracking-wider text-foreground mb-2">
        {name}
      </h3>
      <div className="space-y-1">
        {models.map((model) => (
          <p key={model} className="text-xs text-muted-foreground">{model}</p>
        ))}
      </div>
    </div>
  )
}
