import { Select } from "@snappy/sdk/select";
import { Tap } from "@snappy/ui";
import {
  ArrowDownWideNarrow,
  ChevronDown,
  Grid3X3,
  Image,
  LayoutGrid,
  List,
  ListFilter,
  Search,
  SlidersHorizontal,
  Star,
  X,
} from "lucide-react";

import type { useHistoryBoardState } from "./HistoryBoard.state";

import { tUi, workspaceCopy } from "../../../locales/WorkspaceLocale";
import styles from "../Workspace.module.scss";
import { TaskCard } from "./TaskCard";

export type HistoryBoardViewProps = ReturnType<typeof useHistoryBoardState>;
const ignoreStop = () => undefined;

export const HistoryBoardView = ({
  canReset,
  clearSearch,
  collapsed,
  count,
  emptyCopy,
  expanded,
  filteredBy,
  filtersOpen,
  gallery,
  hasMore,
  large,
  list,
  loading,
  loadingMore,
  loadMore,
  notes,
  onOpen,
  order,
  pluginFilter,
  pluginFilterLabel,
  pluginOptions,
  query,
  resetFilters,
  scope,
  search,
  searching,
  searchKey,
  setOrder,
  setPluginFilter,
  setQuery,
  setScope,
  showMore,
  storageError,
  toggleCollapsed,
  toggleExpanded,
  toggleFilters,
  toggleList,
  toggleSaved,
  toggleSize,
  toolbar,
}: HistoryBoardViewProps) => (
  <section aria-labelledby="history-title" className={styles.historyBoard} id="history">
    <div className={styles.libraryHead}>
      <h2 className={styles.blockTitle} id="history-title">
        <Tap
          ariaControls="work-results"
          ariaExpanded={!collapsed}
          cn={styles.fold}
          disabled={searching}
          onClick={toggleCollapsed}
        >
          {tUi(`myWorks`)}
          <span>{loading ? `` : count}</span>
          <ChevronDown aria-hidden size={15} />
        </Tap>
      </h2>
      <label className={styles.searchBox}>
        <Search aria-hidden size={17} />
        <input
          aria-keyshortcuts="Control+k Meta+k"
          aria-label={tUi(`searchWorksProjects`)}
          onChange={event => setQuery(event.target.value)}
          onKeyDown={searchKey}
          placeholder={tUi(`searchWorks`)}
          ref={search}
          type="search"
          value={query}
        />
        {query === `` ? (
          <kbd>Ctrl K</kbd>
        ) : (
          <Tap ariaLabel={tUi(`clearSearch`)} onClick={clearSearch}>
            <X size={16} />
          </Tap>
        )}
      </label>
      <div className={styles.arrange} hidden={collapsed}>
        <Tap
          ariaControls="library-tools"
          ariaExpanded={filtersOpen}
          ariaLabel={tUi(`worksFilter`)}
          cn={styles.tune}
          onClick={toggleFilters}
          tip={tUi(`worksFilter`)}
        >
          <SlidersHorizontal size={17} />
          {filteredBy ? <span className={styles.indicator} /> : undefined}
        </Tap>
        <Tap
          ariaLabel={list ? tUi(`showGallery`) : tUi(`showList`)}
          cn={styles.switchView}
          onClick={toggleList}
          tip={list ? tUi(`showGallery`) : tUi(`showList`)}
        >
          {list ? <LayoutGrid size={17} /> : <List size={18} />}
        </Tap>
      </div>
    </div>
    <div className={styles.workResults} hidden={collapsed} id="work-results">
      <div className={styles.filterTray} hidden={!filtersOpen} id="library-tools">
        {toolbar}
        <Select
          ariaLabel={tUi(`pluginFilter`)}
          cn={styles.sort}
          groups={[{ options: pluginOptions.map(option => ({ ...option, label: workspaceCopy(option.label) })) }]}
          icon={<ListFilter size={16} />}
          onChange={setPluginFilter}
          value={pluginFilter}
        />
        <Select
          ariaLabel={tUi(`sortWorks`)}
          cn={styles.sort}
          groups={[
            {
              options: [
                { id: `recent`, label: tUi(`newestFirst`) },
                { id: `oldest`, label: tUi(`oldestFirst`) },
                { id: `title`, label: tUi(`byTitle`) },
                { id: `cost`, label: tUi(`byCost`) },
              ],
            },
          ]}
          icon={<ArrowDownWideNarrow size={16} />}
          onChange={setOrder}
          value={order}
        />
        {list ? undefined : (
          <Tap ariaLabel={large ? tUi(`smallCards`) : tUi(`largeCards`)} cn={styles.density} onClick={toggleSize}>
            {large ? <Grid3X3 size={18} /> : <LayoutGrid size={17} />}
          </Tap>
        )}
      </div>
      <fieldset aria-label={tUi(`workView`)} className={styles.scopes} data-scope={scope}>
        <Tap ariaPressed={scope === `all`} onClick={() => setScope(`all`)}>
          {order === `recent` ? tUi(`recent`) : tUi(`allWorks`)}
        </Tap>
        <Tap ariaPressed={scope === `saved`} onClick={() => setScope(`saved`)}>
          <Star size={15} />
          {tUi(`favorites`)}
        </Tap>
        <Tap ariaPressed={scope === `media`} onClick={() => setScope(`media`)}>
          <Image size={15} />
          {tUi(`media`)}
        </Tap>
      </fieldset>
      {pluginFilter === `` ? undefined : (
        <Tap ariaLabel={tUi(`removePluginFilter`)} cn={styles.removeFilter} onClick={() => setPluginFilter(``)}>
          {workspaceCopy(pluginFilterLabel)}
          <X size={14} />
        </Tap>
      )}
      {storageError ? <output>{tUi(`moreStorage`)}</output> : undefined}
      {loading ? (
        <output className={styles.empty}>{tUi(`loadingWorks`)}</output>
      ) : notes.length > 0 ? (
        <>
          <div className={styles.posterGrid} data-large={(large && !list) || undefined} data-list={list || undefined}>
            {notes.map(({ projectName, saved, task }) => (
              <TaskCard
                gallery={gallery}
                key={task.id}
                onOpen={onOpen}
                onSave={() => toggleSaved(task.id)}
                onStop={ignoreStop}
                projectName={projectName}
                saved={saved}
                task={task}
                variant="history"
              />
            ))}
          </div>
          {showMore ? (
            <Tap cn={styles.historyMore} onClick={toggleExpanded}>
              {expanded ? tUi(`collapse`) : tUi(`showMore`)}
            </Tap>
          ) : undefined}
        </>
      ) : (
        <div className={styles.quietEmpty}>
          <Search aria-hidden size={24} />
          <output>{workspaceCopy(emptyCopy)}</output>
          {canReset ? (
            <Tap cn={styles.bannerRetry} onClick={resetFilters}>
              {tUi(`reset`)}
            </Tap>
          ) : undefined}
        </div>
      )}
      {hasMore ? (
        <Tap cn={styles.historyMore} disabled={loadingMore} onClick={loadMore}>
          {tUi(loadingMore ? `olderWorksLoading` : `olderWorksMore`)}
        </Tap>
      ) : undefined}
    </div>
  </section>
);
