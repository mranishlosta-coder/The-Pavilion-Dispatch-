import { User } from 'firebase/auth';
import { Pencil, PenLine } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import {
  ArticleRecord,
  BRIEFING_LIMITS,
  FranchiseCode,
  IPL_FRANCHISE_CODES,
  IplBriefingRecord,
} from '../types/editorial';

interface IplHubSectionProps {
  briefings: IplBriefingRecord[];
  articles: ArticleRecord[];
  user: User | null;
  isAdmin: boolean;
  onSelectArticle: (article: ArticleRecord) => void;
  onWriteIplStory: (teamCode: FranchiseCode) => void;
  onSaveBriefing: (
    briefing: Omit<IplBriefingRecord, 'authorId' | 'updatedAtMs' | 'isStarterSeed'>,
    existsInDb: boolean
  ) => Promise<void>;
}

export function IplHubSection({
  briefings,
  articles,
  user,
  isAdmin,
  onSelectArticle,
  onWriteIplStory,
  onSaveBriefing,
}: IplHubSectionProps) {
  const [selectedTeam, setSelectedTeam] = useState<FranchiseCode>('CSK');
  const [editingNote, setEditingNote] = useState(false);

  const activeBriefing =
    briefings.find((b) => b.teamCode === selectedTeam) || briefings[0];

  const [captain, setCaptain] = useState('');
  const [titlesWon, setTitlesWon] = useState(0);
  const [seasonBrief, setSeasonBrief] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    setEditingNote(false);
    setSaveError('');
    if (activeBriefing) {
      setCaptain(activeBriefing.captain);
      setTitlesWon(activeBriefing.titlesWon);
      setSeasonBrief(activeBriefing.seasonBrief);
    }
  }, [selectedTeam, activeBriefing]);

  const teamArticles = articles.filter(
    (a) =>
      a.category === 'IPL' ||
      a.iplTeam === selectedTeam ||
      a.iplTeam === 'All Teams'
  );

  const focusedTeamArticles = articles.filter((a) => a.iplTeam === selectedTeam);
  const displayArticles =
    focusedTeamArticles.length > 0 ? focusedTeamArticles : teamArticles.slice(0, 4);

  const canEditBriefing = Boolean(user && isAdmin);

  const handleOpenEdit = () => {
    if (!canEditBriefing) return;
    setEditingNote(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeBriefing || !user || !isAdmin) return;
    setSaving(true);
    setSaveError('');
    try {
      await onSaveBriefing(
        {
          teamCode: activeBriefing.teamCode,
          teamName: activeBriefing.teamName,
          city: activeBriefing.city,
          homeGround: activeBriefing.homeGround,
          captain,
          titlesWon,
          seasonBrief,
        },
        !activeBriefing.isStarterSeed
      );
      setEditingNote(false);
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : 'Unable to save IPL franchise note.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <section
      id="ipl-hub"
      aria-labelledby="ipl-hub-heading"
      className="py-12 border-t border-stone-300"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-xs uppercase tracking-widest text-[#9a3412] font-semibold mb-2">
            Indian Premier League Desk
          </p>
          <h2
            id="ipl-hub-heading"
            className="font-serif text-3xl sm:text-4xl font-bold text-[#1c1917]"
          >
            IPL Franchise Dossiers & Team Coverage
          </h2>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={() => onWriteIplStory(selectedTeam)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#1e3a8a] text-white text-sm font-medium hover:bg-[#172554] transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start md:self-auto"
          >
            <PenLine className="w-4 h-4" aria-hidden="true" />
            <span>Write About {selectedTeam}</span>
          </button>
        )}
      </div>

      {/* Franchise selector */}
      <div
        role="tablist"
        aria-label="Select IPL franchise"
        className="flex flex-wrap gap-1.5 p-1.5 bg-[#f0ebe1] border border-stone-200 mb-8"
      >
        {IPL_FRANCHISE_CODES.map((code) => {
          const active = code === selectedTeam;
          return (
            <button
              key={code}
              role="tab"
              type="button"
              aria-selected={active}
              onClick={() => setSelectedTeam(code)}
              className={`px-3.5 py-2 text-xs font-mono font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-[#1c1917] text-white'
                  : 'text-stone-700 hover:bg-white/70 hover:text-stone-950'
              }`}
            >
              {code}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left 7 cols: Active Franchise Dossier */}
        <div className="lg:col-span-7 bg-white border border-stone-200 p-6 sm:p-8">
          {activeBriefing && (
            <>
              <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-stone-200">
                <div>
                  <p className="text-xs uppercase tracking-widest text-stone-500 mb-1">
                    {activeBriefing.city} · {activeBriefing.homeGround}
                  </p>
                  <h3 className="font-serif text-2xl sm:text-3xl font-bold text-[#1c1917]">
                    {activeBriefing.teamName}
                  </h3>
                </div>

                {canEditBriefing && !editingNote && (
                  <button
                    type="button"
                    onClick={handleOpenEdit}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-stone-300 text-stone-700 hover:text-stone-950 hover:border-stone-500 transition-colors cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Edit IPL Note</span>
                  </button>
                )}
              </div>

              <dl className="grid grid-cols-3 gap-4 py-5 border-b border-stone-200">
                <div>
                  <dt className="text-[11px] uppercase tracking-wider text-stone-500 mb-1">
                    Code
                  </dt>
                  <dd className="font-mono tabular-nums text-base font-medium text-[#1c1917]">
                    {activeBriefing.teamCode}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] uppercase tracking-wider text-stone-500 mb-1">
                    Captain
                  </dt>
                  <dd className="text-sm font-semibold text-[#1c1917]">
                    {activeBriefing.captain}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] uppercase tracking-wider text-stone-500 mb-1">
                    IPL Titles
                  </dt>
                  <dd className="font-mono tabular-nums text-base font-medium text-[#9a3412]">
                    {activeBriefing.titlesWon}
                  </dd>
                </div>
              </dl>

              {!editingNote ? (
                <div className="pt-6">
                  <p className="text-xs uppercase tracking-widest text-stone-500 mb-3">
                    Season Tactical Outlook
                  </p>
                  <p className="text-[15px] leading-relaxed text-stone-800">
                    {activeBriefing.seasonBrief}
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSave} className="pt-6 space-y-4">
                  {saveError && (
                    <p className="text-xs text-red-700 bg-red-50 border border-red-200 p-2.5">
                      {saveError}
                    </p>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="ipl-captain"
                        className="block text-xs font-semibold uppercase tracking-wider text-stone-700 mb-1"
                      >
                        Captain
                      </label>
                      <input
                        id="ipl-captain"
                        type="text"
                        required
                        minLength={BRIEFING_LIMITS.CAPTAIN_MIN}
                        maxLength={BRIEFING_LIMITS.CAPTAIN_MAX}
                        value={captain}
                        onChange={(e) => setCaptain(e.target.value)}
                        className="w-full px-3 py-2 border border-stone-300 text-sm focus:outline-none focus:border-[#1e3a8a]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="ipl-titles"
                        className="block text-xs font-semibold uppercase tracking-wider text-stone-700 mb-1"
                      >
                        Titles Won
                      </label>
                      <input
                        id="ipl-titles"
                        type="number"
                        min={BRIEFING_LIMITS.TITLES_MIN}
                        max={BRIEFING_LIMITS.TITLES_MAX}
                        value={titlesWon}
                        onChange={(e) => setTitlesWon(Number(e.target.value))}
                        className="w-full px-3 py-2 border border-stone-300 text-sm font-mono tabular-nums focus:outline-none focus:border-[#1e3a8a]"
                      />
                    </div>
                  </div>
                  <div>
                    <label
                      htmlFor="ipl-brief"
                      className="block text-xs font-semibold uppercase tracking-wider text-stone-700 mb-1"
                    >
                      IPL Season Note
                    </label>
                    <textarea
                      id="ipl-brief"
                      rows={4}
                      required
                      minLength={BRIEFING_LIMITS.SEASON_BRIEF_MIN}
                      maxLength={BRIEFING_LIMITS.SEASON_BRIEF_MAX}
                      value={seasonBrief}
                      onChange={(e) => setSeasonBrief(e.target.value)}
                      className="w-full px-3 py-2 border border-stone-300 text-sm leading-relaxed focus:outline-none focus:border-[#1e3a8a]"
                    />
                  </div>
                  <div className="flex items-center justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => setEditingNote(false)}
                      className="px-3.5 py-2 text-xs font-medium text-stone-600 hover:text-stone-900 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={saving}
                      className="px-5 py-2 bg-[#1e3a8a] text-white text-xs font-medium hover:bg-[#172554] transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {saving ? 'Saving...' : 'Save Note'}
                    </button>
                  </div>
                </form>
              )}
            </>
          )}
        </div>

        {/* Right 5 cols: Related IPL Dispatches + Compact Franchise Ledger */}
        <div className="lg:col-span-5 space-y-8">
          <div>
            <div className="flex items-baseline justify-between border-b border-stone-300 pb-2.5 mb-4">
              <h3 className="font-serif text-lg font-bold text-[#1c1917]">
                {focusedTeamArticles.length > 0
                  ? `${selectedTeam} Dispatches`
                  : 'Recent IPL Coverage'}
              </h3>
              <span className="text-xs font-mono tabular-nums text-stone-500">
                {displayArticles.length} {displayArticles.length === 1 ? 'story' : 'stories'}
              </span>
            </div>

            {displayArticles.length === 0 ? (
              <p className="text-sm text-stone-600 py-4">
                No dispatches filed for {selectedTeam} yet. Use “Write About{' '}
                {selectedTeam}” to publish the first report.
              </p>
            ) : (
              <div className="divide-y divide-stone-200">
                {displayArticles.slice(0, 4).map((article) => (
                  <button
                    key={article.id}
                    type="button"
                    onClick={() => onSelectArticle(article)}
                    className="w-full text-left py-4 group cursor-pointer block"
                  >
                    <div className="flex items-center gap-2 text-xs text-stone-500 mb-1.5">
                      <span className="text-[#9a3412] font-medium">
                        {article.iplTeam !== 'None' ? article.iplTeam : article.category}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{article.readMinutes} min read</span>
                    </div>
                    <h4 className="font-serif text-base font-bold text-[#1c1917] group-hover:text-[#1e3a8a] transition-colors leading-snug mb-1">
                      {article.title}
                    </h4>
                    <p className="text-xs text-stone-600 line-clamp-2">
                      {article.deck}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="border-t border-stone-300 pt-5">
            <h3 className="text-xs uppercase tracking-widest text-stone-500 font-semibold mb-3">
              Franchise Championship Roll
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-stone-300 text-stone-500">
                    <th className="py-2 font-medium">Team</th>
                    <th className="py-2 font-medium">Captain</th>
                    <th className="py-2 font-medium text-right">Titles</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200">
                  {briefings.map((team) => (
                    <tr
                      key={team.teamCode}
                      onClick={() => setSelectedTeam(team.teamCode)}
                      className={`cursor-pointer transition-colors ${
                        team.teamCode === selectedTeam
                          ? 'bg-[#f0ebe1]/80 font-medium'
                          : 'hover:bg-stone-100/70'
                      }`}
                    >
                      <td className="py-2 font-mono text-[#1c1917]">
                        {team.teamCode}
                      </td>
                      <td className="py-2 text-stone-700">{team.captain}</td>
                      <td className="py-2 text-right font-mono tabular-nums text-stone-900">
                        {team.titlesWon}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
