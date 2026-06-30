import { EmptyType } from '@/components/empty/constant';
import Empty from '@/components/empty/empty';
import HighLightMarkdown from '@/components/highlight-markdown';
import { FilterButton } from '@/components/list-filter-bar';
import { FilterPopover } from '@/components/list-filter-bar/filter-popover';
import { FilterCollection } from '@/components/list-filter-bar/interface';
import { Card } from '@/components/ui/card';
import { useTranslate } from '@/hooks/common-hooks';
import { useTestRetrieval } from '@/hooks/use-knowledge-request';
import {
  IKnowledgeGraphDebug,
  ITestingChunk,
} from '@/interfaces/database/dataset';
import { t } from 'i18next';
import camelCase from 'lodash/camelCase';
import { useMemo } from 'react';

const similarityList: Array<{ field: keyof ITestingChunk; label: string }> = [
  { field: 'similarity', label: 'Hybrid Similarity' },
  { field: 'term_similarity', label: 'Term Similarity' },
  { field: 'vector_similarity', label: 'Vector Similarity' },
];

const ChunkTitle = ({ item }: { item: ITestingChunk }) => {
  const { t } = useTranslate('knowledgeDetails');
  return (
    <div className="text-xs text-text-sub-title-invert italic space-x-4 rtl:space-x-reverse">
      {similarityList.map((x) => (
        <p key={x.field} className="inline">
          {((item[x.field] as number) * 100).toFixed(2)}{' '}
          <dfn>{t(camelCase(x.field))}</dfn>
        </p>
      ))}
    </div>
  );
};

const KgDebugSection = ({
  label,
  items,
}: {
  label: string;
  items?: string[];
}) => {
  if (!items?.length) {
    return null;
  }

  return (
    <div className="space-y-2">
      <p className="text-xs font-medium text-text-secondary">{label}</p>
      <div className="flex flex-wrap gap-2">
        {items.map((item) => (
          <span
            key={`${label}-${item}`}
            className="rounded-full border border-border-button px-2 py-1 text-xs text-text-primary"
          >
            {item}
          </span>
        ))}
      </div>
    </div>
  );
};

const KgDebugPanel = ({ debug }: { debug?: IKnowledgeGraphDebug }) => {
  if (!debug?.enabled) {
    return null;
  }

  const statusText = debug.inserted
    ? '已插入图谱结果'
    : '本次没有插入图谱结果';

  return (
    <Card className="px-5 py-4 bg-transparent shadow-none border border-border-button">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm font-semibold">知识图谱调试</span>
          <span className="rounded-full bg-background-card px-2 py-1 text-xs text-text-secondary">
            {statusText}
          </span>
          <span className="rounded-full bg-background-card px-2 py-1 text-xs text-text-secondary">
            {debug.reason || 'unknown'}
          </span>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <KgDebugSection
            label="问题抽取实体"
            items={debug.entities_from_query}
          />
          <KgDebugSection
            label="问题抽取类型"
            items={debug.answer_type_keywords}
          />
          <KgDebugSection
            label="实体精确命中"
            items={debug.exact_entity_hits}
          />
          <KgDebugSection
            label="实体向量命中"
            items={debug.vector_entity_hits}
          />
          <KgDebugSection
            label="实体类型命中"
            items={debug.type_entity_hits}
          />
          <KgDebugSection
            label="子图实体命中"
            items={debug.subgraph_entity_hits}
          />
          <KgDebugSection
            label="关系精确命中"
            items={debug.exact_relation_hits}
          />
          <KgDebugSection
            label="关系向量命中"
            items={debug.vector_relation_hits}
          />
          <KgDebugSection
            label="子图关系命中"
            items={debug.subgraph_relation_hits}
          />
          <KgDebugSection
            label="最终使用的实体"
            items={debug.retrieved_entities}
          />
          <KgDebugSection
            label="最终使用的关系"
            items={debug.retrieved_relations}
          />
          <KgDebugSection
            label="N-hop 扩展关系"
            items={debug.n_hop_relations}
          />
        </div>
      </div>
    </Card>
  );
};

type TestingResultProps = Pick<
  ReturnType<typeof useTestRetrieval>,
  'data' | 'filterValue' | 'handleFilterSubmit' | 'loading'
>;

export function TestingResult({
  filterValue,
  handleFilterSubmit,
  loading,
  data,
}: TestingResultProps) {
  const filters: FilterCollection[] = useMemo(() => {
    return [
      {
        field: 'doc_ids',
        label: 'File',
        list:
          data.doc_aggs?.map((x) => ({
            id: x.doc_id,
            label: x.doc_name,
            count: x.count,
          })) ?? [],
      },
    ];
  }, [data.doc_aggs]);

  return (
    <article className="size-full flex flex-col">
      <header className="flex-0 px-5 py-3 flex justify-between items-center">
        <h2 className="font-semibold text-base leading-8">
          {t('knowledgeDetails.testResults')}
        </h2>
        <span className="mr-auto text-sm text-text-secondary pl-2">
          {t('common.total')}: {data.total}
        </span>

        <FilterPopover
          filters={filters}
          onChange={handleFilterSubmit}
          value={filterValue}
        >
          <FilterButton></FilterButton>
        </FilterPopover>
      </header>

      <>
        {data.chunks?.length > 0 && !loading && (
          <>
            <section className="px-5 pb-5 flex flex-col gap-5 overflow-auto scrollbar-thin min-h-0">
              <KgDebugPanel debug={data.kg_debug} />
              {data.chunks?.map((x) => (
                <article key={x.chunk_id}>
                  <Card className="px-5 py-2.5 bg-transparent shadow-none">
                    <ChunkTitle item={x}></ChunkTitle>
                    <div className="!mt-2.5">
                      <HighLightMarkdown>
                        {x.content_with_weight}
                      </HighLightMarkdown>
                    </div>
                  </Card>
                </article>
              ))}
            </section>
          </>
        )}
        {!data.chunks?.length && !loading && (
          <div className="size-full p-5 flex flex-col gap-5">
            <KgDebugPanel debug={data.kg_debug} />
            <div className="flex-1 flex justify-center items-center">
              <div>
                <Empty type={EmptyType.SearchData} iconWidth={80}>
                  <div className="text-text-secondary text-sm">
                    {t(
                      data.isRuned
                        ? 'knowledgeDetails.noTestResultsForRuned'
                        : 'knowledgeDetails.noTestResultsForNotRuned',
                    )}
                  </div>
                </Empty>
              </div>
            </div>
          </div>
        )}
      </>
    </article>
  );
}
