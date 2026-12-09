import React from 'react';
import * as THREE from 'three';
import { getDifficultyConfig, type GameStateData } from '../core/GameState';
import { buildingPointToWorld } from '../environment/leang-leang/BuildingConfig';
import { getNpcPlacements } from '../systems/NPCManager';
import { getStoryObjectives } from '../systems/StoryProgression';

interface MapUIProps {
  state: GameStateData;
  onClose: () => void;
}

export const MapUI: React.FC<MapUIProps> = ({ state, onClose }) => {
  const diffCfg = getDifficultyConfig(state.currentDifficulty);
  const revealsAll = diffCfg.mapRevealsUnvisited;

  // Map world coords onto SVG (0..300 X, 0..260 Y)
  const toSvgX = (wx: number) => {
    if (state.currentLevel === 1) return 150 + (wx / 55) * 115;
    return 150 + (wx / 25) * 118;
  };
  const toSvgY = (wz: number) => {
    if (state.currentLevel === 0) return 130 + (wz / 6) * 95;
    if (state.currentLevel === 1) return 195 + ((wz - 15) / 140) * 165;
    return 126 + (wz / 28) * 112;
  };

  const px = toSvgX(state.playerPosition.x);
  const py = toSvgY(state.playerPosition.z);
  const yawDeg = (-state.playerPosition.yaw * 180) / Math.PI;


  const levelTitle =
    state.currentLevel === 0
      ? 'Denah Ruang Penelitian Arkeologi (Prolog)'
      : state.currentLevel === 2
        ? 'Rute Sungai Purba & Leang Pettakere'
        : state.currentLevel === 3
          ? 'Peta Eksplorasi Leang Pettae'
          : 'Peta Kawasan Taman Prasejarah Leang-Leang';

  const level2Stations = [
    { id: 'l2_station_1', x: 2.8, z: 10, label: 'Titik I' },
    { id: 'l2_station_2', x: -5.8, z: 2.5, label: 'Titik II' },
    { id: 'l2_station_3', x: 10.6, z: -4.5, label: 'Titik III' },
    { id: 'l2_station_4', x: -7.6, z: -12.5, label: 'Titik IV' },
    { id: 'l2_station_5', x: 6.6, z: -15.8, label: 'Titik V' },
  ];

  const l2HiddenFound = state.discoveredHiddenRoutes.includes('route_l2_spring_fissure');
  const activeObjective = getStoryObjectives(state)[0];
  const npcMarkers = getNpcPlacements(1).map((npc) => ({
    id: npc.id,
    name: npc.id === 'daeng_rannu' ? 'Daeng Rannu' : npc.id === 'dr_ratna' ? 'Daeng Baco' : 'Ardi',
    x: npc.position[0],
    z: npc.position[2],
  })).concat(getNpcPlacements(0).map((npc) => {
    const marker = buildingPointToWorld(new THREE.Vector3(...npc.position));
    return { id: 'dr_ratna', name: 'Daeng Baco', x: marker.x, z: marker.z };
  }));

  return (
    <div className="fixed inset-0 z-30 pointer-events-auto bg-[#0c0b09]/84 flex items-center justify-center p-4">
      <div className="w-full max-w-xl bg-[#191611] border border-[#c89b4b]/45 rounded-lg p-6 flex flex-col gap-4">
        <div className="flex items-center justify-between border-b border-[#8e7446]/30 pb-3">
          <div>
            <h2 className="font-display text-xl text-[#f3ece0]">{levelTitle}</h2>
            <p className="text-xs text-[#b5aa94]">
              {!state.hasMap && state.currentLevel === 1
                ? 'Anda belum mengambil Peta Penelitian di Pos Penjaga.'
                : revealsAll
                  ? `Mode ${diffCfg.label}: Peta topografi menampilkan seluruh titik survei dan jalur.`
                  : `Mode Kabur (${diffCfg.label}): Peta hanya menandai lokasi yang sudah Anda dokumentasikan.`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 text-xs bg-[#c89b4b] hover:bg-[#d8ac5c] text-[#17130d] font-semibold rounded cursor-pointer whitespace-nowrap shrink-0"
          >
            Tutup [M]
          </button>
        </div>

        {!state.hasMap && state.currentLevel === 1 ? (
          <div className="p-6 bg-[#211d16] border border-[#8e7446]/30 rounded-md text-center flex flex-col gap-2">
            <div className="text-sm font-semibold text-[#e3b967]">Peta Penelitian Belum Diambil</div>
            <p className="text-xs text-[#d6cbb6] max-w-md mx-auto leading-relaxed">
              Pergilah menuju bangunan kayu <strong className="text-[#f3ece0]">Pos Penjaga</strong> di sebelah kiri
              jalur masuk (dekat lentera hangat), lalu tekan <strong className="text-[#f3ece0]">E</strong> pada peta
              di atas meja untuk membukanya.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <svg
              viewBox="0 0 300 260"
              className="w-full h-72 rounded border border-[#a88243]/40 bg-[#dfd0ad]"
              aria-label="Peta Topografi Leang-Leang"
            >
              {state.currentLevel === 0 ? (
                <>
                  <rect x="45" y="25" width="210" height="210" fill="#cbb994" stroke="#7d603b" strokeWidth="2" />
                  <rect x="115" y="102" width="70" height="36" fill="#704c2c" />
                  <text x="122" y="124" fontSize="8" fill="#f6efe2" fontWeight="bold">
                    Meja Studi
                  </text>
                  <rect x="132" y="25" width="36" height="8" fill="#4f351e" />
                  <text x="116" y="44" fontSize="8" fill="#3a2815" fontWeight="bold">
                    Pintu Utara
                  </text>
                </>
              ) : state.currentLevel === 3 ? (
                <>
                  <rect x="88" y={toSvgY(6)} width="124" height={toSvgY(-24.6) - toSvgY(6)} rx="18" fill="#cbb994" stroke="#5d462b" strokeWidth="2" />
                  <circle cx={toSvgX(0)} cy={toSvgY(6)} r="5" fill="#b91c1c" />
                  <text x={toSvgX(0) + 7} y={toSvgY(6)} fontSize="6" fill="#7f1d1d">Pintu masuk</text>
                  <circle cx={toSvgX(0)} cy={toSvgY(-17.1)} r="5" fill="#ca8a04" />
                  <text x={toSvgX(0) + 7} y={toSvgY(-17.1)} fontSize="6" fill="#7f1d1d">Panel lukisan</text>
                  <text x="150" y="246" textAnchor="middle" fontSize="7" fill="#2d2114" fontWeight="bold">Lorong & lantai gua</text>
                </>
              ) : (
                <>
                  {/* Karst contour hills */}
                  <ellipse cx="75" cy="95" rx="34" ry="26" fill="#c9b68c" stroke="#94784d" strokeWidth="1" />
                  <ellipse cx="228" cy="100" rx="38" ry="28" fill="#c9b68c" stroke="#94784d" strokeWidth="1" />
                  <ellipse cx="82" cy="195" rx="30" ry="22" fill="#c9b68c" stroke="#94784d" strokeWidth="1" />
                  <ellipse cx="225" cy="195" rx="32" ry="24" fill="#c9b68c" stroke="#94784d" strokeWidth="1" />
                </>
              )}

              {/* Level 1 Landmarks: Full Denah Taman Arkeologi Leang-Leang */}
              {state.currentLevel === 1 && (
                <>
                  {/* Background Karst Mountain Ridge (East and North) */}
                  <path
                    d={`M ${toSvgX(35)} ${toSvgY(25)} L ${toSvgX(45)} ${toSvgY(-30)} L ${toSvgX(52)} ${toSvgY(-85)} L ${toSvgX(40)} ${toSvgY(-140)} L ${toSvgX(-45)} ${toSvgY(-145)} L ${toSvgX(-55)} ${toSvgY(-80)}`}
                    fill="none"
                    stroke="#94784d"
                    strokeWidth="14"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.45"
                  />
                  <text x={toSvgX(46)} y={toSvgY(-100)} fontSize="7.5" fill="#5c4323" fontWeight="bold">
                    BUKIT KARST
                  </text>

                  {/* River Corridor */}
                  <path
                    d={`M ${toSvgX(36)} ${toSvgY(30)} Q ${toSvgX(24)} ${toSvgY(-10)} ${toSvgX(14)} ${toSvgY(-45)} T ${toSvgX(10.5)} ${toSvgY(-75)} T ${toSvgX(15)} ${toSvgY(-130)}`}
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="7"
                    strokeLinecap="round"
                    opacity="0.75"
                  />
                  <text x={toSvgX(20)} y={toSvgY(-30)} fontSize="6.5" fill="#0369a1" fontWeight="bold">
                    Sungai
                  </text>

                  {/* Wooden Footbridge */}
                  <rect
                    x={toSvgX(11) - 4}
                    y={toSvgY(-75) - 8}
                    width="8"
                    height="16"
                    fill="#78350f"
                    stroke="#451a03"
                    strokeWidth="1"
                  />
                  <text x={toSvgX(11) + 6} y={toSvgY(-75) + 3} fontSize="6" fill="#451a03" fontWeight="bold">
                    Jembatan
                  </text>

                  {/* Main Entrance Gate & Road */}
                  <path
                    d={`M ${toSvgX(0)} ${toSvgY(26)} L ${toSvgX(0)} ${toSvgY(0)} L ${toSvgX(0)} ${toSvgY(-10)}`}
                    fill="none"
                    stroke="#a89274"
                    strokeWidth="8"
                    strokeLinecap="round"
                  />
                  <rect
                    x={toSvgX(0) - 14}
                    y={toSvgY(0) - 4}
                    width="28"
                    height="8"
                    fill={state.gateUnlocked ? '#22c55e' : '#dc2626'}
                    stroke="#1e293b"
                    strokeWidth="1"
                  />
                  <text x={toSvgX(0)} y={toSvgY(0) + 12} textAnchor="middle" fontSize="6.5" fill="#1e293b" fontWeight="bold">
                    GERBANG (ANDA DI SINI)
                  </text>

                  {/* Facility A: Bola Leppangeng */}
                  <rect
                    x={toSvgX(20) - 8}
                    y={toSvgY(-12) - 6}
                    width="16"
                    height="12"
                    fill="#854d0e"
                    stroke="#451a03"
                    strokeWidth="1.2"
                  />
                  <text x={toSvgX(20)} y={toSvgY(-12) + 2} textAnchor="middle" fontSize="6.5" fill="#fef08a" fontWeight="bold">
                    A
                  </text>
                  <text x={toSvgX(20)} y={toSvgY(-12) + 12} textAnchor="middle" fontSize="5.5" fill="#2d2114" fontWeight="bold">
                    Bola Leppangeng
                  </text>

                  {/* Facility B: Pusat Informasi (A-Frame) */}
                  <polygon
                    points={`${toSvgX(-28)},${toSvgY(-32) - 8} ${toSvgX(-28) - 8},${toSvgY(-32) + 6} ${toSvgX(-28) + 8},${toSvgY(-32) + 6}`}
                    fill="#0284c7"
                    stroke="#0369a1"
                    strokeWidth="1.2"
                  />
                  <text x={toSvgX(-28)} y={toSvgY(-32) + 3} textAnchor="middle" fontSize="6.5" fill="#ffffff" fontWeight="bold">
                    B
                  </text>
                  <text x={toSvgX(-28)} y={toSvgY(-32) + 12} textAnchor="middle" fontSize="5.5" fill="#2d2114" fontWeight="bold">
                    Pusat Informasi
                  </text>

                  {/* Facility C: Ruang Rapat, Musala, Toilet */}
                  <rect
                    x={toSvgX(-34) - 10}
                    y={toSvgY(-54) - 5}
                    width="20"
                    height="10"
                    fill="#15803d"
                    stroke="#14532d"
                    strokeWidth="1"
                  />
                  <text x={toSvgX(-34)} y={toSvgY(-54) + 2} textAnchor="middle" fontSize="6.5" fill="#ffffff" fontWeight="bold">
                    C
                  </text>
                  <text x={toSvgX(-34)} y={toSvgY(-54) + 11} textAnchor="middle" fontSize="5.5" fill="#2d2114" fontWeight="bold">
                    Fasilitas / Musala
                  </text>

                  {/* Facility D: Taman Batu */}
                  <ellipse
                    cx={toSvgX(-13)}
                    cy={toSvgY(-72)}
                    rx="22"
                    ry="18"
                    fill="#64748b"
                    stroke="#334155"
                    strokeWidth="1.5"
                    strokeDasharray="3 2"
                    opacity="0.8"
                  />
                  <text x={toSvgX(-13)} y={toSvgY(-72) + 2} textAnchor="middle" fontSize="8" fill="#ffffff" fontWeight="bold">
                    D
                  </text>
                  <text x={toSvgX(-13)} y={toSvgY(-72) + 11} textAnchor="middle" fontSize="6" fill="#1e293b" fontWeight="bold">
                    Taman Batu Karst
                  </text>

                  {/* Facility E: Bola Toana */}
                  <rect
                    x={toSvgX(-9) - 7}
                    y={toSvgY(-112) - 5}
                    width="14"
                    height="10"
                    fill="#a16207"
                    stroke="#713f12"
                    strokeWidth="1"
                  />
                  <text x={toSvgX(-9)} y={toSvgY(-112) + 2} textAnchor="middle" fontSize="6.5" fill="#ffffff" fontWeight="bold">
                    E
                  </text>
                  <text x={toSvgX(-9)} y={toSvgY(-112) + 11} textAnchor="middle" fontSize="5.5" fill="#2d2114" fontWeight="bold">
                    Bola Toana
                  </text>

                  {/* Facility G: Leang Pettae (Lower cave at foot of cliff) */}
                  <circle
                    cx={toSvgX(36)}
                    cy={toSvgY(-34)}
                    r="8"
                    fill="#b91c1c"
                    stroke="#7f1d1d"
                    strokeWidth="1.2"
                  />
                  <text x={toSvgX(36)} y={toSvgY(-34) + 2.5} textAnchor="middle" fontSize="7" fill="#ffffff" fontWeight="bold">
                    G
                  </text>
                  <text x={toSvgX(36)} y={toSvgY(-34) + 12} textAnchor="middle" fontSize="5.5" fill="#7f1d1d" fontWeight="bold">
                    Leang Pettae
                  </text>

                  {/* Facility F: Leang Petta Kere (High cliff grotto ~15m) */}
                  <circle
                    cx={toSvgX(41)}
                    cy={toSvgY(-84)}
                    r="8"
                    fill="#dc2626"
                    stroke="#991b1b"
                    strokeWidth="1.2"
                  />
                  <text x={toSvgX(41)} y={toSvgY(-84) + 2.5} textAnchor="middle" fontSize="7" fill="#ffffff" fontWeight="bold">
                    F
                  </text>
                  <text x={toSvgX(41)} y={toSvgY(-84) + 12} textAnchor="middle" fontSize="5.5" fill="#991b1b" fontWeight="bold">
                    Leang Petta Kere
                  </text>
                </>
              )}

              {/* Level 2 Karst Valley Map */}
              {state.currentLevel === 2 && (
                <>
                  <rect x="28" y="42" width="54" height="150" rx="6" fill="#6b8d7a" opacity="0.6" />
                  <text x="34" y="122" fontSize="8" fill="#1e3127" fontWeight="bold">
                    Lanskap Karst
                  </text>

                  <path
                    d={`M ${toSvgX(1.5)} ${toSvgY(28)} Q ${toSvgX(3)} ${toSvgY(12)} ${toSvgX(0)} ${toSvgY(0)} Q ${toSvgX(-3)} ${toSvgY(-12)} ${toSvgX(Math.sin(-22.5 * 0.09) * 3.2)} ${toSvgY(-22.5)}`}
                    fill="none"
                    stroke="#8f6f46"
                    strokeWidth="11"
                    strokeLinecap="round"
                    opacity="0.65"
                  />

                  {level2Stations.map((st) => {
                    const visited = state.collectedResearchItems.includes(st.id);
                    if (!revealsAll && !visited) return null;
                    return (
                      <g key={st.id}>
                        <circle
                          cx={toSvgX(st.x)}
                          cy={toSvgY(st.z)}
                          r="5"
                          fill={visited ? '#3d7c47' : '#2c5e6b'}
                          stroke="#fff7e6"
                          strokeWidth="1"
                        />
                        <text
                          x={toSvgX(st.x) + 7}
                          y={toSvgY(st.z) + 3}
                          fontSize="7.5"
                          fill="#2d2114"
                          fontWeight="bold"
                        >
                          {st.label}
                        </text>
                      </g>
                    );
                  })}

                  {(revealsAll || l2HiddenFound) && (
                    <g>
                      <circle cx={toSvgX(-11.4)} cy={toSvgY(-7.2)} r="4.5" fill="#7d2b22" />
                      <text x={toSvgX(-11.4) - 24} y={toSvgY(-7.2) - 8} fontSize="7" fill="#6b2319" fontWeight="bold">
                        Celah Rahasia
                      </text>
                    </g>
                  )}

                  <g>
                    <circle cx={toSvgX(0)} cy={toSvgY(-31)} r="7" fill="#b91c1c" stroke="#7f1d1d" strokeWidth="1.2" />
                    <text x={toSvgX(0) + 9} y={toSvgY(-31) + 2} fontSize="7" fill="#7f1d1d" fontWeight="bold">Leang Pettakere</text>
                  </g>

                  {(revealsAll || state.solvedPuzzleIds.includes('puzzle_l2_karst_synthesis')) && (
                    <g>
                      <polygon
                        points={`${toSvgX(-2.8)},${toSvgY(-22.5) - 6} ${toSvgX(-2.8) + 6},${toSvgY(-22.5) + 5} ${toSvgX(-2.8) - 6},${toSvgY(-22.5) + 5}`}
                        fill="#b87b22"
                      />
                      <text x={toSvgX(-2.8) + 9} y={toSvgY(-22.5) + 3} fontSize="8" fill="#2d2114" fontWeight="bold">
                        Titik Pengamatan
                      </text>
                    </g>
                  )}
                </>
              )}

              {/* Fog-of-war shroud on Nightmare/Hardcore */}
              {!revealsAll && state.currentLevel > 0 && (
                <rect
                  x="0"
                  y="0"
                  width="300"
                  height="260"
                  fill="none"
                  stroke="#3b2b18"
                  strokeDasharray="6 4"
                  strokeWidth="3"
                />
              )}

              {/* Player Marker */}
              {state.currentLevel === 1 && (
                <>
                  {[
                    { x: -28, z: 23, label: 'Tenda Penelitian', visible: true, color: '#8b5e34' },
                    { x: 38.5, z: -40, label: 'Leang Pettae', visible: true, color: '#8b5e34' },
                    { x: 41, z: -84, label: 'Leang Pettakere', visible: state.discoveredClues.includes('discovery_leang_pettakere'), color: '#147c8b' },
                    { x: 39, z: -114, label: 'Ruang Altar', visible: state.discoveredClues.includes('discovery_altar'), color: '#8b2f2f' },
                  ].filter((mark) => mark.visible).map((mark) => (
                    <g key={mark.label} transform={`translate(${toSvgX(mark.x)}, ${toSvgY(mark.z)})`}>
                      <circle r="4" fill={mark.color} stroke="#fff7e6" strokeWidth="1" />
                      <text x="6" y="2" fontSize="6.5" fill="#3b2b18" fontWeight="bold">{mark.label}</text>
                    </g>
                  ))}
                </>
              )}
              {npcMarkers.map((npc) => (
                <g key={npc.id} transform={`translate(${toSvgX(npc.x)}, ${toSvgY(npc.z)})`}>
                  <circle r="5" fill="#236b56" stroke="#fff7e6" strokeWidth="1.2" />
                  <text x="7" y="2" fontSize="6.5" fill="#17483a" fontWeight="bold">{npc.name}</text>
                </g>
              ))}
              <g transform={`translate(${px}, ${py}) rotate(${yawDeg})`}>
                <polygon points="0,-8 6,6 0,3 -6,6" fill="#9c2c1b" stroke="#fff7e6" strokeWidth="1.2" />
              </g>

              <text x="12" y="18" fontSize="9" fill="#3b2b18" fontWeight="bold">
                U ↑ · SKALA LOKASI LEANG-LEANG
              </text>
            </svg>
            <div className="flex flex-wrap gap-4 text-xs text-[#c7bca7]">
              <span>Segitiga Merah: Posisi Arkeolog</span>
              <span>Titik Hijau: NPC · {npcMarkers.map((npc) => npc.name).join(', ')}</span>
              {state.currentLevel === 1 && (
                <>
                  <span>Kotak Cokelat: Pos Penjaga</span>
                  <span>Titik Biru: Papan Informasi</span>
                </>
              )}
              {state.currentLevel === 2 && (
                <>
                  <span>Titik Biru/Hijau: Titik Riset I–V</span>
                  <span>Titik Merah Tua: Jalur Rahasia Barat</span>
                </>
              )}
              {state.currentLevel === 3 && (
                <>
                  <span>Titik Merah: Marker pintu masuk</span>
                  <span>Titik Emas: Panel seni cadas dan marker inspeksi</span>
                  <span>Lorong: lantai dalam gua Leang Pettae</span>
                </>
              )}
            </div>
          </div>
        )}
        <section className="border-t border-[#8e7446]/30 pt-3" aria-label="Misi kawasan">
          <h3 className="text-[11px] tracking-[0.12em] text-[#d6b16a] mb-2">MISI KAWASAN</h3>
          <p className="text-xs font-semibold text-[#f3ece0]">{activeObjective?.title ?? 'Jelajahi kawasan dan temukan petunjuk baru.'}</p>
          <p className="mt-1 text-[10px] text-[#b5aa94]">Penanda lokasi rahasia terbuka saat cerita dan eksplorasi menemukannya. Anda bebas menjelajahi area lain.</p>
        </section>
      </div>
    </div>
  );
};
