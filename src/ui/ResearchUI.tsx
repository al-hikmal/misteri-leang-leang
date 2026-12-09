import React, { useState } from 'react';
import { DIFFICULTY_CONFIGS, type GameStateData } from '../core/GameState';
import {
  ARTIFACTS_CATALOG,
  type AnalyzeArtifactResult,
  type ArtifactClassification,
} from '../systems/ArtifactSystem';
import {
  getRequiredAnalysisTarget,
  getSampleOptionsForDifficulty,
  RESEARCH_SAMPLES,
  type AnalyzeSampleResult,
  type ResearchDiscipline,
} from '../systems/ResearchSystem';
import { getFyiCards } from '../data/fyiData';

interface ResearchUIProps {
  state: GameStateData;
  onAnalyzeSample: (sampleId: string, chosenIdx: number) => AnalyzeSampleResult;
  onAnalyzeArtifact: (
    artifactId: string,
    materialIdx: number,
    eraIdx: number,
    classification: ArtifactClassification,
  ) => AnalyzeArtifactResult;
  onClose: () => void;
}

const DISCIPLINE_LABELS: Record<ResearchDiscipline | 'all', string> = {
  all: 'Semua Disiplin',
  geologi: 'Geologi Karst',
  seni_cadas: 'Seni Cadas',
  ekologi: 'Ekologi & Konservasi',
};

export const ResearchUI: React.FC<ResearchUIProps> = ({
  state,
  onAnalyzeSample,
  onAnalyzeArtifact,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'samples' | 'artifacts' | 'fyi'>(
    state.collectedArtifactIds.length > 0 && state.analyzedArtifactIds.length < state.collectedArtifactIds.length
      ? 'artifacts'
      : 'samples',
  );
  const [filter, setFilter] = useState<ResearchDiscipline | 'all'>('all');
  const [selectedOptions, setSelectedOptions] = useState<Record<string, number>>({});
  const [feedbackMap, setFeedbackMap] = useState<Record<string, AnalyzeSampleResult>>({});

  // Artifact analysis selections
  const [artMatSelections, setArtMatSelections] = useState<Record<string, number>>({});
  const [artEraSelections, setArtEraSelections] = useState<Record<string, number>>({});
  const [artClassSelections, setArtClassSelections] = useState<
    Record<string, ArtifactClassification>
  >({});
  const [artFeedback, setArtFeedback] = useState<Record<string, AnalyzeArtifactResult>>({});

  const collectedSamples = RESEARCH_SAMPLES.filter((s) => state.collectedSampleIds.includes(s.id));
  const filteredSamples =
    filter === 'all' ? collectedSamples : collectedSamples.filter((s) => s.discipline === filter);

  const levelSamplesCollected = collectedSamples.filter((s) => s.levelId === state.currentLevel).length;
  const levelSamplesAnalyzed = collectedSamples.filter(
    (s) => s.levelId === state.currentLevel && state.analyzedSampleIds.includes(s.id),
  ).length;
  const requiredLevelTarget = getRequiredAnalysisTarget(state.currentLevel, state.currentDifficulty);
  const diffCfg = DIFFICULTY_CONFIGS[state.currentDifficulty];

  const collectedArtifacts = ARTIFACTS_CATALOG.filter((a) =>
    state.collectedArtifactIds.includes(a.id),
  );
  const fyiCards = getFyiCards(state.collectedFyiIds);

  const handleSubmitSample = (sampleId: string) => {
    const picked = selectedOptions[sampleId];
    if (picked === undefined) {
      setFeedbackMap((prev) => ({
        ...prev,
        [sampleId]: {
          success: false,
          alreadyAnalyzed: false,
          pointsAwarded: 0,
          message: 'Pilih salah satu hipotesis di atas terlebih dahulu.',
        },
      }));
      return;
    }
    const res = onAnalyzeSample(sampleId, picked);
    setFeedbackMap((prev) => ({ ...prev, [sampleId]: res }));
  };

  const handleSubmitArtifact = (artifactId: string) => {
    const matIdx = artMatSelections[artifactId];
    const eraIdx = artEraSelections[artifactId];
    const cls = artClassSelections[artifactId];

    if (matIdx === undefined || eraIdx === undefined || !cls) {
      setArtFeedback((prev) => ({
        ...prev,
        [artifactId]: {
          success: false,
          alreadyAnalyzed: false,
          pointsAwarded: 0,
          message: 'Lengkapi pilihan Material, Periode/Konteks, dan Klasifikasi Fakta vs Fiksi.',
        },
      }));
      return;
    }

    const res = onAnalyzeArtifact(artifactId, matIdx, eraIdx, cls);
    setArtFeedback((prev) => ({ ...prev, [artifactId]: res }));
  };

  return (
    <div className="fixed inset-0 z-30 pointer-events-auto bg-[#0c0b09]/85 flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Panel Riset dan Analisis Artefak"
        className="w-full max-w-3xl bg-[#191611] border border-[#c89b4b]/50 rounded-lg p-6 max-h-[88vh] flex flex-col gap-4 shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#8e7446]/30 pb-3">
          <div>
            <h2 className="font-display text-xl text-[#f3ece0]">
              Laboratorium Riset & Analisis Artefak
            </h2>
            <p className="text-xs text-[#b5aa94] mt-0.5">
              Verifikasi sampel lapangan dan analisis artefak fisik untuk membuka mekanisme & Museum Digital ({diffCfg.label}).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 text-xs bg-[#c89b4b] hover:bg-[#d8ac5c] text-[#17130d] font-semibold rounded cursor-pointer whitespace-nowrap shrink-0"
          >
            Tutup [N]
          </button>
        </div>

        {/* Mode Tabs: Field Samples vs Artifact Analysis */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('samples')}
              className={`px-3.5 py-1.5 rounded text-xs font-semibold cursor-pointer transition-colors ${
                activeTab === 'samples'
                  ? 'bg-[#c89b4b] text-[#17130d]'
                  : 'bg-[#242018] hover:bg-[#312b20] text-[#e3d9c6]'
              }`}
            >
              Sampel Lapangan ({state.analyzedSampleIds.length}/{state.collectedSampleIds.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('artifacts')}
              className={`px-3.5 py-1.5 rounded text-xs font-semibold cursor-pointer transition-colors ${
                activeTab === 'artifacts'
                  ? 'bg-[#c89b4b] text-[#17130d]'
                  : 'bg-[#242018] hover:bg-[#312b20] text-[#e3d9c6]'
              }`}
            >
              Analisis Artefak ({state.analyzedArtifactIds.length}/{state.collectedArtifactIds.length})
            </button>
            <button type="button" onClick={() => setActiveTab('fyi')} className={`px-3.5 py-1.5 rounded text-xs font-semibold cursor-pointer transition-colors ${activeTab === 'fyi' ? 'bg-[#c89b4b] text-[#17130d]' : 'bg-[#242018] hover:bg-[#312b20] text-[#e3d9c6]'}`}>
              Kartu FYI ({fyiCards.length})
            </button>
          </div>

          <div className="text-xs text-[#e3d9c6] bg-[#221e17] border border-[#8e7446]/30 rounded px-3 py-1.5 font-mono-tabular">
            Level {state.currentLevel}: Sampel{' '}
            <strong className="text-[#d6b16a]">
              {levelSamplesAnalyzed}/{requiredLevelTarget}
            </strong>{' '}
            · Terkumpul {levelSamplesCollected}
          </div>
        </div>

        {/* TAB 1: RESEARCH SAMPLES */}
        {activeTab === 'samples' && (
          <>
            <div className="flex flex-wrap gap-1.5">
              {(['all', 'geologi', 'seni_cadas', 'ekologi'] as const).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  className={`px-3 py-1 rounded text-xs cursor-pointer transition-colors ${
                    filter === key
                      ? 'bg-[#c89b4b] text-[#17130d] font-semibold'
                      : 'bg-[#242018] hover:bg-[#312b20] text-[#d6cbb6]'
                  }`}
                >
                  {DISCIPLINE_LABELS[key]}
                </button>
              ))}
            </div>

            <div className="overflow-y-auto archaeo-scroll flex flex-col gap-3 pr-1">
              {filteredSamples.length === 0 ? (
                <div className="p-6 bg-[#211d16] border border-[#8e7446]/25 rounded-md text-center">
                  <div className="text-sm font-semibold text-[#e3b967]">Belum Ada Sampel Terkumpul</div>
                  <p className="text-xs text-[#c7bca7] mt-1 max-w-md mx-auto leading-relaxed">
                    Dekati papan informasi, ceruk gelap (dengan Senter [F]), atau stasiun penelitian di
                    lingkungan 3D lalu tekan <strong className="text-[#f3ece0]">E</strong>.
                  </p>
                </div>
              ) : (
                filteredSamples.map((sample) => {
                  const isVerified = state.analyzedSampleIds.includes(sample.id);
                  const options = getSampleOptionsForDifficulty(sample, state.currentDifficulty);
                  const picked = selectedOptions[sample.id];
                  const fb = feedbackMap[sample.id];

                  return (
                    <div
                      key={sample.id}
                      className={`p-4 rounded-md border flex flex-col gap-2.5 ${
                        isVerified
                          ? 'bg-[#1c231a] border-[#69b86c]/45'
                          : 'bg-[#211d16] border-[#8e7446]/35'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="text-[11px] font-mono-tabular tracking-wider text-[#d6b16a]">
                            LEVEL {sample.levelId} · {DISCIPLINE_LABELS[sample.discipline].toUpperCase()} ·{' '}
                            {sample.classification}
                          </span>
                          <h3 className="text-sm font-semibold text-[#f6efe2] mt-0.5">{sample.title}</h3>
                        </div>
                        <span
                          className={`px-2.5 py-0.5 rounded text-[11px] font-semibold ${
                            isVerified
                              ? 'bg-[#2c4a2e] text-[#ccebcc]'
                              : 'bg-[#362b19] text-[#e3b967]'
                          }`}
                        >
                          {isVerified ? 'Terverifikasi' : 'Menunggu Analisis'}
                        </span>
                      </div>

                      <p className="text-xs text-[#cfc4ae] leading-relaxed">
                        <strong className="text-[#e7decb]">Observasi:</strong> {sample.rawObservation}
                      </p>

                      {isVerified ? (
                        <div className="flex flex-col gap-2 pt-1">
                          <div className="p-2.5 rounded bg-[#162017] border border-[#69b86c]/30 text-xs text-[#d6edd7]">
                            <strong>Kesimpulan Terverifikasi:</strong> {sample.verifiedConclusion}
                          </div>
                          <div className="p-2.5 rounded bg-[#252014] border border-[#c89b4b]/40 text-xs text-[#edd8a6]">
                            <strong>Petunjuk Mekanisme Puzzle:</strong> {sample.puzzleClue}
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-col gap-2 pt-1 border-t border-[#8e7446]/25">
                          <div className="text-xs font-medium text-[#f3ece0]">
                            {sample.hypothesisQuestion}
                          </div>
                          <div className="flex flex-col gap-1.5">
                            {options.map((opt) => (
                              <button
                                key={opt.index}
                                type="button"
                                onClick={() =>
                                  setSelectedOptions((prev) => ({ ...prev, [sample.id]: opt.index }))
                                }
                                className={`px-3 py-2 rounded border text-left text-xs cursor-pointer transition-colors ${
                                  picked === opt.index
                                    ? 'bg-[#312819] border-[#d6b16a] text-[#f6efe2]'
                                    : 'bg-[#17140f] hover:bg-[#262118] border-[#8e7446]/25 text-[#d6cbb6]'
                                }`}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>

                          {fb && !fb.success && (
                            <div className="text-xs text-[#f0b4a5]">{fb.message}</div>
                          )}

                          <div className="flex items-center justify-between pt-1">
                            {state.currentDifficulty === 'hardcore' ? (
                              <span className="text-[11px] text-[#d98c7a]">
                                Hardcore: Hipotesis salah mengurangi 25 skor & menurunkan Ketelitian.
                              </span>
                            ) : (
                              <span className="text-[11px] text-[#9b8f7a]">
                                Ketelitian memengaruhi Peringkat S/A/B/C di akhir ekspedisi.
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => handleSubmitSample(sample.id)}
                              className="px-4 py-1.5 rounded bg-[#c89b4b] hover:bg-[#d8ac5c] text-[#17130d] text-xs font-semibold cursor-pointer"
                            >
                              Verifikasi Hipotesis
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </>
        )}

        {/* TAB 2: ARTIFACT ANALYSIS */}
        {activeTab === 'artifacts' && (
          <div className="overflow-y-auto archaeo-scroll flex flex-col gap-3 pr-1">
            {collectedArtifacts.length === 0 ? (
              <div className="p-6 bg-[#211d16] border border-[#8e7446]/25 rounded-md text-center">
                <div className="text-sm font-semibold text-[#e3b967]">
                  Belum Ada Artefak di Meja Laboratorium
                </div>
                <p className="text-xs text-[#c7bca7] mt-1 max-w-md mx-auto leading-relaxed">
                  Temukan tumpuan artefak di Lembah Karst (Level 2), Jalur Rahasia, atau di dalam
                  Sanctum The Lost Archive (Level 3), lalu pindai dengan menekan <strong className="text-[#f3ece0]">E</strong>.
                </p>
              </div>
            ) : (
              collectedArtifacts.map((art) => {
                const isAnalyzed = state.analyzedArtifactIds.includes(art.id);
                const matSel = artMatSelections[art.id];
                const eraSel = artEraSelections[art.id];
                const clsSel = artClassSelections[art.id];
                const fb = artFeedback[art.id];

                return (
                  <div
                    key={art.id}
                    className={`p-4 rounded-md border flex flex-col gap-3 ${
                      isAnalyzed
                        ? 'bg-[#1c231a] border-[#69b86c]/45'
                        : 'bg-[#211d16] border-[#8e7446]/35'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-mono-tabular tracking-wider text-[#d6b16a]">
                          {art.accessionCode} · LEVEL {art.levelId} · {art.provenance}
                        </span>
                        <h3 className="text-sm font-semibold text-[#f6efe2] mt-0.5">{art.title}</h3>
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded text-[11px] font-semibold ${
                          isAnalyzed
                            ? 'bg-[#2c4a2e] text-[#ccebcc]'
                            : 'bg-[#362b19] text-[#e3b967]'
                        }`}
                      >
                        {isAnalyzed ? 'Terkurasi di Museum Digital' : 'Perlu Uji Laboratorium'}
                      </span>
                    </div>

                    <p className="text-xs text-[#cfc4ae] leading-relaxed">
                      <strong className="text-[#e7decb]">Observasi Fisik:</strong> {art.fieldObservation}
                    </p>

                    {isAnalyzed ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        <div className="p-2.5 rounded bg-[#162017] border border-[#69b86c]/30 text-[#d6edd7]">
                          <strong>Material & Zaman:</strong> {art.material} · {art.era}
                        </div>
                        <div className="p-2.5 rounded bg-[#252014] border border-[#c89b4b]/40 text-[#edd8a6]">
                          <strong>Status Provenans:</strong> {art.classification} — {art.archaeologicalContext}
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col gap-3 pt-2 border-t border-[#8e7446]/25">
                        {/* Step 1: Material */}
                        <div>
                          <div className="text-xs font-medium text-[#f3ece0] mb-1.5">
                            1. {art.materialQuestion}
                          </div>
                          <div className="flex flex-col gap-1">
                            {art.materialOptions.map((opt, idx) => (
                              <button
                                key={opt}
                                type="button"
                                onClick={() =>
                                  setArtMatSelections((p) => ({ ...p, [art.id]: idx }))
                                }
                                className={`px-3 py-1.5 rounded border text-left text-xs cursor-pointer ${
                                  matSel === idx
                                    ? 'bg-[#312819] border-[#d6b16a] text-[#f6efe2]'
                                    : 'bg-[#17140f] hover:bg-[#262118] border-[#8e7446]/25 text-[#d6cbb6]'
                                }`}
                              >
                                {opt}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Step 2: Era / Context */}
                        <div>
                          <div className="text-xs font-medium text-[#f3ece0] mb-1.5">
                            2. {art.eraQuestion}
                          </div>
                          <div className="flex flex-col gap-1">
                            {art.eraOptions.map((opt, idx) => (
                              <button
                                key={opt}
                                type="button"
                                onClick={() =>
                                  setArtEraSelections((p) => ({ ...p, [art.id]: idx }))
                                }
                                className={`px-3 py-1.5 rounded border text-left text-xs cursor-pointer ${
                                  eraSel === idx
                                    ? 'bg-[#312819] border-[#d6b16a] text-[#f6efe2]'
                                    : 'bg-[#17140f] hover:bg-[#262118] border-[#8e7446]/25 text-[#d6cbb6]'
                                }`}
                              >
                                {opt}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Step 3: Fact vs Fiction Classification */}
                        <div>
                          <div className="text-xs font-medium text-[#f3ece0] mb-1.5">
                            3. Klasifikasi Kejujuran Sejarah (Fakta Arkeologi vs Fiksi Ekspedisi):
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                            {(
                              [
                                'Fakta Arkeologi Terverifikasi',
                                'Catatan Ekspedisi (Fiksi)',
                              ] as ArtifactClassification[]
                            ).map((cls) => (
                              <button
                                key={cls}
                                type="button"
                                onClick={() =>
                                  setArtClassSelections((p) => ({ ...p, [art.id]: cls }))
                                }
                                className={`px-3 py-2 rounded border text-left text-xs cursor-pointer ${
                                  clsSel === cls
                                    ? 'bg-[#312819] border-[#d6b16a] text-[#f6efe2] font-semibold'
                                    : 'bg-[#17140f] hover:bg-[#262118] border-[#8e7446]/25 text-[#d6cbb6]'
                                }`}
                              >
                                {cls}
                              </button>
                            ))}
                          </div>
                        </div>

                        {fb && !fb.success && (
                          <div className="text-xs text-[#f0b4a5]">{fb.message}</div>
                        )}

                        <div className="flex items-center justify-end pt-1">
                          <button
                            type="button"
                            onClick={() => handleSubmitArtifact(art.id)}
                            className="px-4 py-1.5 rounded bg-[#c89b4b] hover:bg-[#d8ac5c] text-[#17130d] text-xs font-semibold cursor-pointer"
                          >
                            Verifikasi & Arsipkan ke Museum
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {activeTab === 'fyi' && (
          <div className="overflow-y-auto archaeo-scroll flex flex-col gap-3 pr-1">
            {fyiCards.length === 0 ? (
              <div className="p-6 bg-[#211d16] border border-[#8e7446]/25 rounded-md text-center text-sm text-[#c7bca7]">Belum ada Kartu FYI. Amati objek kunci atau berbicara dengan pemandu di area aktif.</div>
            ) : fyiCards.map((card) => (
              <article key={card.id} className="p-4 bg-[#211d16] border border-[#8e7446]/30 rounded-md">
                <div className="text-[10px] tracking-widest text-[#d6b16a]">{card.mission.toUpperCase()} · {card.category.toUpperCase()}</div>
                <h3 className="text-sm font-semibold text-[#f3ece0] mt-1">{card.title}</h3>
                <p className="text-xs text-[#d8cdb8] leading-relaxed mt-2">{card.summary}</p>
                <p className="text-[11px] text-[#e3b967] mt-2">Untuk kuis: {card.quizHint}</p>
                <div className="text-[10px] text-[#a89d86] mt-2">Sumber: {card.sourceLabel}</div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
