"use client";

import { useState, useEffect } from "react";
import { ArrowRight, Shield, TrendingUp, Users, Download, Plus, Edit2, Trash2, Eye } from "lucide-react";

// Types
interface Returns {
  ytd: number;
  "1yr": number;
  "3yr": number;
  "5yr": number;
  "10yr": number;
}

interface Fund {
  id: string;
  name: string;
  provider: string;
  fundCode: string;
  category: string;
  categoryLabel: string;
  riskLevel: number;
  riskLabel: string;
  mer: number;
  returns: Returns;
  objective: string;
  minInvestment: number;
  description: string;
  tags: string[];
}

interface ClientProfile {
  id: string;
  name: string;
  riskTolerance: "low" | "medium" | "high";
  timeHorizon: "short" | "medium" | "long";
  objective: "growth" | "income" | "balanced";
  recommendations?: Fund[];
  createdAt: Date;
}

// Load funds data
async function loadFunds() {
  const [fidelity, mackenzie, rbc] = await Promise.all([
    import("../../data/fidelity.json").then((m) => m.default.funds),
    import("../../data/mackenzie.json").then((m) => m.default.funds),
    import("../../data/rbc.json").then((m) => m.default.funds),
  ]);
  return [...fidelity, ...mackenzie, ...rbc];
}

// Scoring algorithm
function scoreFund(fund: Fund, profile: ClientProfile): number {
  let score = 0;

  // Risk fit (20%)
  const riskMap: Record<string, number> = { low: 1, medium: 2, high: 3 };
  const profileRisk = riskMap[profile.riskTolerance];
  const fundRisk = fund.riskLevel / 2; // Normalize to 1-2.5
  const riskDiff = Math.abs(profileRisk - fundRisk);
  score += (1 - riskDiff / 2) * 20;

  // Performance (40%)
  const avgReturn = (fund.returns["1yr"] + fund.returns["3yr"] + fund.returns["5yr"]) / 3;
  score += Math.min(avgReturn, 15) / 15 * 40;

  // Fees - MER (20%)
  score += Math.max(0, (2.5 - fund.mer) / 2) * 20;

  // Objective fit (20%)
  if (fund.objective === profile.objective || fund.objective === "balanced") {
    score += 20;
  }

  return Math.round(score);
}

// Format returns with years
function formatReturns(returns: Fund["returns"]): string {
  const currentYear = new Date().getFullYear();
  return `${currentYear}: +${returns["1yr"]}%   ${currentYear - 3}-${currentYear - 1}: +${returns["3yr"]}%/an   ${currentYear - 5}-${currentYear - 1}: +${returns["5yr"]}%/an`;
}

// Main Component
export default function Home() {
  const [view, setView] = useState<"clients" | "form" | "results">("clients");
  const [clients, setClients] = useState<ClientProfile[]>([]);
  const [currentProfile, setCurrentProfile] = useState<ClientProfile | null>(null);
  const [funds, setFunds] = useState<Fund[]>([]);
  const [loading, setLoading] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    riskTolerance: "medium" as "low" | "medium" | "high",
    timeHorizon: "medium" as "short" | "medium" | "long",
    objective: "balanced" as "growth" | "income" | "balanced",
  });

  // Load funds on mount
  useEffect(() => {
    loadFunds().then(setFunds);
    
    // Load clients from localStorage
    const saved = localStorage.getItem("fundAdvisor_clients");
    if (saved) {
      try {
        setClients(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to load clients:", e);
      }
    }
  }, []);

  // Save clients to localStorage when changed
  useEffect(() => {
    localStorage.setItem("fundAdvisor_clients", JSON.stringify(clients));
  }, [clients]);

  const handleSubmit = async () => {
    if (!formData.name) return;
    setLoading(true);

    // Load funds
    const allFunds = await loadFunds();

    // Create profile
    const profile: ClientProfile = {
      id: crypto.randomUUID(),
      ...formData,
      createdAt: new Date(),
    };

    // Score and sort funds
    const scored = allFunds
      .map((fund: Fund) => ({
        fund,
        score: scoreFund(fund, profile),
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
      .map((s) => s.fund);

    profile.recommendations = scored;
    setCurrentProfile(profile);

    // Add to clients if new
    setClients((prev) => {
      const existing = prev.find((c) => c.id === profile.id);
      if (existing) {
        return prev.map((c) => (c.id === profile.id ? profile : c));
      }
      return [...prev, profile];
    });

    setLoading(false);
    setView("results");
  };

  const handleDeleteClient = (id: string) => {
    setClients((prev) => prev.filter((c) => c.id !== id));
  };

  const handleEditClient = (client: ClientProfile) => {
    setFormData({
      name: client.name,
      riskTolerance: client.riskTolerance,
      timeHorizon: client.timeHorizon,
      objective: client.objective,
    });
    setCurrentProfile(client);
    setView("form");
  };

  const handleViewClient = (client: ClientProfile) => {
    setCurrentProfile(client);
    setView("results");
  };

  // Views
  if (view === "clients") {
    return (
      <div className="min-h-screen bg-slate-50">
        <header className="bg-white border-b border-slate-200 py-4 px-6">
          <div className="max-w-6xl mx-auto flex justify-between items-center">
            <h1 className="text-xl font-bold text-slate-900">Fund Advisor</h1>
            <p className="text-sm text-slate-500">Demo Mode</p>
          </div>
        </header>

        <main className="max-w-6xl mx-auto px-6 py-8">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-slate-900">Mes Clients (Démo)</h2>
            <button
              onClick={() => {
                setFormData({ name: "", riskTolerance: "medium", timeHorizon: "medium", objective: "balanced" });
                setCurrentProfile(null);
                setView("form");
              }}
              disabled={clients.length >= 3}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Plus className="w-4 h-4" />
              Nouveau Client
            </button>
          </div>

          {clients.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
              <Users className="w-12 h-12 text-slate-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-slate-900 mb-2">Aucun client</h3>
              <p className="text-slate-500 mb-4">
                Créez jusqu'à 3 profils clients pour comparer les recommandations.
              </p>
              <button
                onClick={() => setView("form")}
                className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Ajouter un client
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {clients.map((client) => (
                <div key={client.id} className="bg-white rounded-xl border border-slate-200 p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="font-semibold text-slate-900">{client.name}</h3>
                      <p className="text-sm text-slate-500">
                        {client.riskTolerance === "low" ? "Faible" : client.riskTolerance === "medium" ? "Moyen" : "Élevé"} risque •{" "}
                        {client.timeHorizon === "short" ? "Court" : client.timeHorizon === "medium" ? "Moyen" : "Long"} terme
                      </p>
                    </div>
                    <span className="text-2xl">👤</span>
                  </div>
                  <div className="flex flex-wrap gap-2 mb-4">
                    <span className="px-2 py-1 bg-slate-100 text-slate-600 text-xs rounded">
                      {client.objective === "growth" ? "Croissance" : client.objective === "income" ? "Revenu" : "Équilibré"}
                    </span>
                  </div>
                  {client.recommendations && (
                    <p className="text-sm text-slate-500 mb-4">{client.recommendations.length} fonds recommandés</p>
                  )}
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleViewClient(client)}
                      className="flex-1 flex items-center justify-center gap-1 px-3 py-2 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 text-sm"
                    >
                      <Eye className="w-4 h-4" />
                      Voir
                    </button>
                    <button
                      onClick={() => handleEditClient(client)}
                      className="px-3 py-2 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteClient(client.id)}
                      className="px-3 py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
              {clients.length < 3 && (
                <button
                  onClick={() => {
                    setFormData({ name: "", riskTolerance: "medium", timeHorizon: "medium", objective: "balanced" });
                    setCurrentProfile(null);
                    setView("form");
                  }}
                  className="border-2 border-dashed border-slate-300 rounded-xl p-6 flex flex-col items-center justify-center text-slate-400 hover:border-slate-400 hover:text-slate-500 transition"
                >
                  <Plus className="w-8 h-8 mb-2" />
                  <span>Ajouter un client</span>
                </button>
              )}
            </div>
          )}

          {clients.length >= 2 && (
            <div className="mt-8 text-center">
              <button className="px-6 py-3 bg-slate-900 text-white rounded-lg hover:bg-slate-800 flex items-center gap-2 mx-auto">
                <Users className="w-5 h-5" />
                Comparer tous les clients
              </button>
            </div>
          )}
        </main>
      </div>
    );
  }

  if (view === "form") {
    return (
      <div className="min-h-screen bg-slate-50">
        <header className="bg-white border-b border-slate-200 py-4 px-6">
          <div className="max-w-2xl mx-auto flex justify-between items-center">
            <button onClick={() => setView("clients")} className="text-slate-500 hover:text-slate-700">
              ← Retour
            </button>
            <h1 className="text-xl font-bold text-slate-900">Nouveau Client</h1>
            <div className="w-16" />
          </div>
        </header>

        <main className="max-w-2xl mx-auto px-6 py-8">
          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <div className="mb-6">
              <label className="block text-sm font-medium text-slate-700 mb-2">Nom du client</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Ex: Marie Tremblay"
                className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <div className="mb-6">
              <label className="block text-sm font-medium text-slate-700 mb-2">Tolerance au risque</label>
              <div className="grid grid-cols-3 gap-3">
                {(["low", "medium", "high"] as const).map((risk) => (
                  <button
                    key={risk}
                    onClick={() => setFormData({ ...formData, riskTolerance: risk })}
                    className={`px-4 py-3 rounded-lg border-2 transition ${
                      formData.riskTolerance === risk
                        ? "border-blue-600 bg-blue-50 text-blue-700"
                        : "border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    {risk === "low" ? "Faible" : risk === "medium" ? "Moyen" : "Élevé"}
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-6">
              <label className="block text-sm font-medium text-slate-700 mb-2">Horizon temporel</label>
              <div className="grid grid-cols-3 gap-3">
                {(["short", "medium", "long"] as const).map((horizon) => (
                  <button
                    key={horizon}
                    onClick={() => setFormData({ ...formData, timeHorizon: horizon })}
                    className={`px-4 py-3 rounded-lg border-2 transition ${
                      formData.timeHorizon === horizon
                        ? "border-blue-600 bg-blue-50 text-blue-700"
                        : "border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    {horizon === "short" ? "- 3 ans" : horizon === "medium" ? "3-10 ans" : "10+ ans"}
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-8">
              <label className="block text-sm font-medium text-slate-700 mb-2">Objectif</label>
              <div className="grid grid-cols-3 gap-3">
                {(["growth", "income", "balanced"] as const).map((obj) => (
                  <button
                    key={obj}
                    onClick={() => setFormData({ ...formData, objective: obj })}
                    className={`px-4 py-3 rounded-lg border-2 transition ${
                      formData.objective === obj
                        ? "border-blue-600 bg-blue-50 text-blue-700"
                        : "border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    {obj === "growth" ? "Croissance" : obj === "income" ? "Revenu" : "Équilibré"}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={handleSubmit}
              disabled={!formData.name || loading}
              className="w-full flex items-center justify-center gap-2 px-6 py-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? "Calcul en cours..." : "Trouver les fonds"}
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </main>
      </div>
    );
  }

  // Results view
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 py-4 px-6">
        <div className="max-w-4xl mx-auto flex justify-between items-center">
          <button onClick={() => setView("clients")} className="text-slate-500 hover:text-slate-700">
            ← Retour
          </button>
          <div className="text-center">
            <h1 className="text-xl font-bold text-slate-900">Recommandations</h1>
            <p className="text-sm text-slate-500">pour {currentProfile?.name}</p>
          </div>
          <button className="px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 flex items-center gap-2">
            <Download className="w-4 h-4" />
            PDF
          </button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-8">
        <div className="bg-white rounded-xl border border-slate-200 p-6 mb-6">
          <h2 className="text-sm font-medium text-slate-500 mb-4">Profil du client</h2>
          <div className="flex gap-4">
            <span className="px-3 py-1 bg-slate-100 text-slate-700 rounded-full text-sm">
              <Shield className="w-4 h-4 inline mr-1" />
              {currentProfile?.riskTolerance === "low" ? "Faible" : currentProfile?.riskTolerance === "medium" ? "Moyen" : "Élevé"} risque
            </span>
            <span className="px-3 py-1 bg-slate-100 text-slate-700 rounded-full text-sm">
              <TrendingUp className="w-4 h-4 inline mr-1" />
              {currentProfile?.timeHorizon === "short" ? "Court" : currentProfile?.timeHorizon === "medium" ? "Moyen" : "Long"} terme
            </span>
            <span className="px-3 py-1 bg-slate-100 text-slate-700 rounded-full text-sm">
              {currentProfile?.objective === "growth" ? "Croissance" : currentProfile?.objective === "income" ? "Revenu" : "Équilibré"}
            </span>
          </div>
        </div>

        <div className="space-y-4">
          {currentProfile?.recommendations?.map((fund, index) => (
            <div key={fund.id} className="bg-white rounded-xl border border-slate-200 p-6">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <div className="flex items-center gap-3 mb-1">
                    <span className="text-2xl font-bold text-blue-600">#{index + 1}</span>
                    <h3 className="text-lg font-semibold text-slate-900">{fund.name}</h3>
                  </div>
                  <p className="text-sm text-slate-500">
                    {fund.provider.toUpperCase()} • {fund.categoryLabel} • {fund.fundCode}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-emerald-600">{fund.returns["1yr"]}%</p>
                  <p className="text-sm text-slate-500">1 an</p>
                </div>
              </div>

              <div className="bg-slate-50 rounded-lg p-4 mb-4">
                <p className="text-sm text-slate-600 mb-2">
                  <span className="font-medium">Returns:</span> {formatReturns(fund.returns)}
                </p>
                <div className="flex gap-4 text-sm">
                  <span>MÉRITER: <span className="font-semibold">{fund.mer}%</span></span>
                  <span>Risque: <span className="font-semibold">{fund.riskLabel}</span></span>
                  <span>Min: <span className="font-semibold">${fund.minInvestment}</span></span>
                </div>
              </div>

              <p className="text-sm text-slate-600">{fund.description}</p>

              <div className="flex flex-wrap gap-2 mt-4">
                {fund.tags.map((tag) => (
                  <span key={tag} className="px-2 py-1 bg-slate-100 text-slate-600 text-xs rounded">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
