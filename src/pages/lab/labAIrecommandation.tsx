import React, { useState, useRef, useEffect } from 'react';
import { 
  Send, 
  Bot, 
  User, 
  Sparkles, 
  Lightbulb, 
  Users, 
  FileText,
  Award,
  X,
  Mic,
  Paperclip,
  Loader,
  ChevronRight,
  BarChart3,
  Globe,
  MessageCircle,
  ThumbsUp,
  TrendingUp,
  Target,
  Clock
} from 'lucide-react';

interface Message {
  id: string;
  type: 'user' | 'bot';
  content: string;
  timestamp: Date;
  suggestions?: string[];
  metrics?: {
    publications?: number;
    citations?: number;
    hIndex?: number;
    collaborations?: number;
  };
}

interface Recommendation {
  id: string;
  title: string;
  description: string;
  impact: 'high' | 'medium' | 'low';
  category: 'publications' | 'collaborations' | 'researchers' | 'strategy';
  icon: React.ReactNode;
  action?: string;
  expectedImprovement?: string;
}

export const LabAIRecommendations: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      type: 'bot',
      content: "Bonjour Chef de laboratoire ! 👋 Je suis votre assistant IA. Je peux vous aider à analyser les performances de votre laboratoire et vous proposer des recommandations stratégiques. Que souhaitez-vous explorer aujourd'hui ?",
      timestamp: new Date(),
      suggestions: [
        "Analyser les performances du laboratoire",
        "Identifier des collaborateurs potentiels",
        "Recommandations pour augmenter les publications",
        "Tendances de recherche émergentes"
      ]
    }
  ]);
  
  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [activeTab, setActiveTab] = useState<'chat' | 'recommendations'>('recommendations');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Données mockées du laboratoire
  const labData = {
    name: "Laboratoire d'Intelligence Artificielle",
    stats: {
      publications: 145,
      citations: 3420,
      avgHIndex: 12.5,
      researchers: 28,
      teams: 5,
      collaborations: 23,
      internationalCollab: 15,
      growthRate: 12
    },
    topResearchers: [
      { name: "Dr. Ahmed Benali", hIndex: 28, field: "Deep Learning" },
      { name: "Dr. Fatima Zohra", hIndex: 24, field: "Computer Vision" },
      { name: "Dr. Karim Said", hIndex: 21, field: "NLP" }
    ],
    recentPublications: [
      { title: "Advanced Neural Networks", citations: 45, year: 2024 },
      { title: "Transformer Models for Arabic NLP", citations: 32, year: 2024 },
      { title: "Computer Vision in Healthcare", citations: 28, year: 2023 }
    ]
  };

  // Recommandations générées par l'IA
  const recommendations: Recommendation[] = [
    {
      id: '1',
      title: 'Augmenter les collaborations internationales',
      description: 'Votre laboratoire a uniquement 15% de collaborations internationales. Cibler des institutions en France et au Canada pourrait augmenter vos publications de 30%.',
      impact: 'high',
      category: 'collaborations',
      icon: <Globe className="w-5 h-5" />,
      action: 'Voir les partenaires potentiels',
      expectedImprovement: '+30% publications'
    },
    {
      id: '2',
      title: 'Renforcer l\'équipe en NLP',
      description: 'La demande en traitement automatique du langage naturel est en hausse de 45%. Recruter un chercheur spécialisé pourrait positionner votre labo comme leader régional.',
      impact: 'high',
      category: 'researchers',
      icon: <Users className="w-5 h-5" />,
      action: 'Consulter les profils recommandés',
      expectedImprovement: '+25% impact'
    },
    {
      id: '3',
      title: 'Cibler des conférences premium',
      description: 'Vos chercheurs publient beaucoup dans des conférences nationales. Cibler NeurIPS, CVPR ou ACL augmenterait significativement votre visibilité internationale.',
      impact: 'medium',
      category: 'publications',
      icon: <Award className="w-5 h-5" />,
      action: 'Voir le calendrier des conférences',
      expectedImprovement: '+40% visibilité'
    },
    {
      id: '4',
      title: 'Créer un pôle de recherche en IA éthique',
      description: "L'IA éthique est un domaine émergent avec peu de concurrence en Algérie. Prendre une longueur d'avance pourrait attirer des financements internationaux.",
      impact: 'high',
      category: 'strategy',
      icon: <Lightbulb className="w-5 h-5" />,
      action: 'Explorer le potentiel',
      expectedImprovement: 'Nouveaux financements'
    },
    {
      id: '5',
      title: 'Organiser un workshop international',
      description: "Organiser un événement avec des chercheurs étrangers renforcerait votre réseau et augmenterait les co-publications.",
      impact: 'medium',
      category: 'collaborations',
      icon: <Users className="w-5 h-5" />,
      action: 'Planifier',
      expectedImprovement: '+15 collaborations'
    },
    {
      id: '6',
      title: 'Augmenter le H-index moyen',
      description: "Le H-index moyen de votre laboratoire est de 12.5. Cibler des publications dans des journaux à fort impact pourrait l'augmenter à 18 dans les 2 ans.",
      impact: 'high',
      category: 'strategy',
      icon: <TrendingUp className="w-5 h-5" />,
      action: 'Voir la stratégie',
      expectedImprovement: 'H-index +44%'
    }
  ];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async () => {
    if (!inputMessage.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      type: 'user',
      content: inputMessage,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setIsTyping(true);

    setTimeout(() => {
      const botResponse = generateBotResponse(inputMessage);
      setMessages(prev => [...prev, botResponse]);
      setIsTyping(false);
    }, 1500);
  };

  const generateBotResponse = (userInput: string): Message => {
    const input = userInput.toLowerCase();
    
    if (input.includes('performance') || input.includes('statistiques')) {
      return {
        id: Date.now().toString(),
        type: 'bot',
        content: `📊 **Analyse des performances de votre laboratoire**\n\n` +
                `🔹 **Publications**: ${labData.stats.publications} articles (↑${labData.stats.growthRate}% vs année dernière)\n` +
                `🔹 **Citations**: ${labData.stats.citations.toLocaleString()} (moyenne de 23.6 par article)\n` +
                `🔹 **H-Index moyen**: ${labData.stats.avgHIndex}\n` +
                `🔹 **Chercheurs**: ${labData.stats.researchers} dans ${labData.stats.teams} équipes\n` +
                `🔹 **Collaborations internationales**: ${labData.stats.internationalCollab}%\n\n` +
                `Votre laboratoire se positionne dans le top 15% des laboratoires similaires. Les points forts sont la productivité et l'impact des publications.`,
        timestamp: new Date(),
        metrics: {
          publications: labData.stats.publications,
          citations: labData.stats.citations,
          hIndex: labData.stats.avgHIndex,
          collaborations: labData.stats.collaborations
        }
      };
    }
    
    if (input.includes('recommandation') || input.includes('suggestion') || input.includes('améliorer')) {
      return {
        id: Date.now().toString(),
        type: 'bot',
        content: `💡 **Recommandations personnalisées pour votre laboratoire**\n\n` +
                `1. **Priorité haute**: Augmenter les collaborations internationales (+30% potentiel)\n` +
                `2. **Opportunité**: Recruter un expert en NLP pour répondre à la demande croissante\n` +
                `3. **Stratégie**: Cibler des conférences top-tier (NeurIPS, CVPR, ACL)\n\n` +
                `📌 Pour plus de détails, consultez l'onglet "Recommandations détaillées" ci-dessous.`,
        timestamp: new Date(),
        suggestions: [
          "Voir les collaborations potentielles",
          "Analyser les profils des chercheurs",
          "Calendrier des conférences"
        ]
      };
    }
    
    if (input.includes('collaboration') || input.includes('partenaire')) {
      return {
        id: Date.now().toString(),
        type: 'bot',
        content: `🤝 **Opportunités de collaboration identifiées**\n\n` +
                `**Institutions recommandées:**\n` +
                `• 🇫🇷 Université Paris-Saclay (France) - 8 publications communes potentielles\n` +
                `• 🇨🇦 Université de Montréal (Canada) - Expertise en Deep Learning\n` +
                `• 🇩🇪 Max Planck Institute (Allemagne) - Leader en IA fondamentale\n\n` +
                `**Chercheurs compatibles:**\n` +
                `• Dr. Marie Lambert (NLP) - Taux de collaboration: 92%\n` +
                `• Pr. Thomas Bernard (Computer Vision) - 15 publications communes possibles`,
        timestamp: new Date()
      };
    }
    
    return {
      id: Date.now().toString(),
      type: 'bot',
      content: `Merci pour votre question ! 🤖\n\nJe peux vous aider avec:\n` +
               `• 📊 **Analyse des performances** - Statistiques détaillées du laboratoire\n` +
               `• 💡 **Recommandations** - Suggestions pour améliorer vos métriques\n` +
               `• 🤝 **Collaborations** - Identification de partenaires potentiels\n` +
               `• 📝 **Publications** - Stratégies pour augmenter l'impact\n\n` +
               `Que souhaitez-vous explorer ?`,
      timestamp: new Date(),
      suggestions: [
        "Analyser la performance",
        "Voir les recommandations",
        "Trouver des collaborations"
      ]
    };
  };

  const handleSuggestionClick = (suggestion: string) => {
    setInputMessage(suggestion);
    setTimeout(() => handleSendMessage(), 100);
  };

  const getImpactColor = (impact: string) => {
    switch(impact) {
      case 'high': return 'bg-red-100 text-red-700 border-red-200';
      case 'medium': return 'bg-yellow-100 text-yellow-700 border-yellow-200';
      default: return 'bg-blue-100 text-blue-700 border-blue-200';
    }
  };

  const getImpactIcon = (impact: string) => {
    switch(impact) {
      case 'high': return <Target className="w-3 h-3" />;
      case 'medium': return <Clock className="w-3 h-3" />;
      default: return <ThumbsUp className="w-3 h-3" />;
    }
  };

  const filteredRecommendations = selectedCategory === 'all' 
    ? recommendations 
    : recommendations.filter(r => r.category === selectedCategory);

  const categories = [
    { id: 'all', label: 'Toutes', icon: <Sparkles className="w-4 h-4" /> },
    { id: 'collaborations', label: 'Collaborations', icon: <Globe className="w-4 h-4" /> },
    { id: 'publications', label: 'Publications', icon: <FileText className="w-4 h-4" /> },
    { id: 'researchers', label: 'Chercheurs', icon: <Users className="w-4 h-4" /> },
    { id: 'strategy', label: 'Stratégie', icon: <Target className="w-4 h-4" /> }
  ];

  return (
    <div className="space-y-6">
      {/* Header avec statistiques rapides */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Score IA</p>
              <p className="text-2xl font-bold text-gray-900">85<span className="text-sm">/100</span></p>
            </div>
            <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-green-600" />
            </div>
          </div>
          <p className="text-xs text-green-600 mt-2">↑ 12% vs mois dernier</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Recommandations actives</p>
              <p className="text-2xl font-bold text-gray-900">{recommendations.length}</p>
            </div>
            <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
              <Lightbulb className="w-5 h-5 text-purple-600" />
            </div>
          </div>
          <p className="text-xs text-purple-600 mt-2">{recommendations.filter(r => r.impact === 'high').length} prioritaires</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Impact potentiel</p>
              <p className="text-2xl font-bold text-gray-900">+42<span className="text-sm">%</span></p>
            </div>
            <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
              <BarChart3 className="w-5 h-5 text-blue-600" />
            </div>
          </div>
          <p className="text-xs text-blue-600 mt-2">Croissance projetée</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Conversations</p>
              <p className="text-2xl font-bold text-gray-900">{messages.filter(m => m.type === 'user').length}</p>
            </div>
            <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center">
              <MessageCircle className="w-5 h-5 text-orange-600" />
            </div>
          </div>
          <p className="text-xs text-orange-600 mt-2">Questions posées</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="flex border-b border-gray-200 px-6">
          <button
            onClick={() => setActiveTab('recommendations')}
            className={`px-6 py-4 text-sm font-medium transition-colors relative ${
              activeTab === 'recommendations'
                ? 'text-primary-600'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4" />
              Recommandations IA
            </div>
            {activeTab === 'recommendations' && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary-600"></div>
            )}
          </button>
          <button
            onClick={() => setActiveTab('chat')}
            className={`px-6 py-4 text-sm font-medium transition-colors relative ${
              activeTab === 'chat'
                ? 'text-primary-600'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <div className="flex items-center gap-2">
              <MessageCircle className="w-4 h-4" />
              Assistant Chat
            </div>
            {activeTab === 'chat' && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary-600"></div>
            )}
          </button>
        </div>

        {/* Content - Recommendations Tab */}
        {activeTab === 'recommendations' && (
          <div className="p-6">
            {/* Category Filters */}
            <div className="flex flex-wrap gap-2 mb-6">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    selectedCategory === cat.id
                      ? 'bg-primary-600 text-white shadow-md'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {cat.icon}
                  {cat.label}
                </button>
              ))}
            </div>

            {/* Recommendations Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {filteredRecommendations.map((rec) => (
                <div
                  key={rec.id}
                  className="border border-gray-200 rounded-xl p-5 hover:shadow-lg transition-all duration-300 bg-white"
                >
                  <div className="flex items-start gap-4">
                    <div className={`p-3 rounded-xl ${
                      rec.category === 'collaborations' ? 'bg-blue-50 text-blue-600' :
                      rec.category === 'publications' ? 'bg-green-50 text-green-600' :
                      rec.category === 'researchers' ? 'bg-purple-50 text-purple-600' :
                      'bg-orange-50 text-orange-600'
                    }`}>
                      {rec.icon}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
                        <h3 className="font-semibold text-gray-900">
                          {rec.title}
                        </h3>
                        <span className={`inline-flex items-center gap-1 text-xs px-2 py-1 rounded-full ${getImpactColor(rec.impact)}`}>
                          {getImpactIcon(rec.impact)}
                          {rec.impact === 'high' ? 'Priorité haute' : rec.impact === 'medium' ? 'Priorité moyenne' : 'Priorité basse'}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 mb-3">
                        {rec.description}
                      </p>
                      {rec.expectedImprovement && (
                        <div className="mb-3 inline-block bg-gray-100 rounded-lg px-2 py-1">
                          <span className="text-xs text-gray-600">
                            📈 Amélioration estimée: <strong className="text-green-600">{rec.expectedImprovement}</strong>
                          </span>
                        </div>
                      )}
                      {rec.action && (
                        <button className="text-primary-600 text-sm font-medium hover:text-primary-700 flex items-center gap-1 mt-2">
                          {rec.action}
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {filteredRecommendations.length === 0 && (
              <div className="text-center py-12">
                <Sparkles className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500">Aucune recommandation dans cette catégorie</p>
              </div>
            )}
          </div>
        )}

        {/* Content - Chat Tab */}
        {activeTab === 'chat' && (
          <div className="h-[600px] flex flex-col">
            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`max-w-[70%] ${
                    message.type === 'user'
                      ? 'bg-primary-600 text-white rounded-2xl rounded-br-md'
                      : 'bg-gray-100 text-gray-800 rounded-2xl rounded-bl-md'
                  } p-4`}>
                    <div className="flex items-center gap-2 mb-2">
                      {message.type === 'bot' ? (
                        <Bot className="w-4 h-4" />
                      ) : (
                        <User className="w-4 h-4" />
                      )}
                      <span className="text-xs opacity-75">
                        {message.timestamp.toLocaleTimeString()}
                      </span>
                    </div>
                    <div className="text-sm whitespace-pre-wrap">
                      {message.content}
                    </div>
                    
                    {message.metrics && (
                      <div className="mt-3 pt-2 border-t border-white/20 grid grid-cols-2 gap-3">
                        <div>
                          <div className="text-xs opacity-75">Publications</div>
                          <div className="font-semibold">{message.metrics.publications}</div>
                        </div>
                        <div>
                          <div className="text-xs opacity-75">Citations</div>
                          <div className="font-semibold">{message.metrics.citations?.toLocaleString()}</div>
                        </div>
                      </div>
                    )}
                    
                    {message.suggestions && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {message.suggestions.map((suggestion, idx) => (
                          <button
                            key={idx}
                            onClick={() => handleSuggestionClick(suggestion)}
                            className="text-xs bg-white/20 hover:bg-white/30 px-3 py-1 rounded-full transition-colors"
                          >
                            {suggestion}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              
              {isTyping && (
                <div className="flex justify-start">
                  <div className="bg-gray-100 rounded-2xl rounded-bl-md p-4">
                    <div className="flex items-center gap-2">
                      <Loader className="w-4 h-4 animate-spin text-primary-600" />
                      <span className="text-sm text-gray-600">L'IA réfléchit...</span>
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <div className="border-t border-gray-200 p-4 bg-gray-50">
              <div className="flex items-center gap-3">
                <button className="p-2 hover:bg-gray-200 rounded-full transition-colors">
                  <Paperclip className="w-5 h-5 text-gray-500" />
                </button>
                <button className="p-2 hover:bg-gray-200 rounded-full transition-colors">
                  <Mic className="w-5 h-5 text-gray-500" />
                </button>
                <input
                  ref={inputRef}
                  type="text"
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                  placeholder="Posez votre question à l'assistant IA..."
                  className="flex-1 px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 text-sm bg-white"
                />
                <button
                  onClick={handleSendMessage}
                  disabled={!inputMessage.trim()}
                  className="p-2 bg-primary-600 hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl transition-colors"
                >
                  <Send className="w-5 h-5 text-white" />
                </button>
              </div>
              <p className="text-xs text-gray-400 text-center mt-3">
                L'IA analyse les données de votre laboratoire en temps réel pour vous fournir des réponses personnalisées
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};