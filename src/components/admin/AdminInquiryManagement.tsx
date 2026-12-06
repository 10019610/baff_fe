// M-047 어드민 문의 목록 — LDS 부품으로만 짠다(위키 lds §14-0-b). API · 쿼리 키 · 거르기 · 검색 · 쪽 넘기기는 옛 화면 그대로.
// 줄을 누르면 주소 값 ?inquiry=<id> 로 상세 모달을 연다(새로고침해도 그 문의가 열린 채 · 닫으면 값을 뺀다).
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';

import { Button } from '../lds/button';
import { Skeleton } from '../lds/common';
import { ListTable, PageHead, type TableColumn } from '../lds/patterns';
import {
  Card,
  FilterBar,
  PageStack,
  SearchInput,
  StatePager,
} from '../lds/parts-finance';
import { TileGrid, ValueTile } from '../lds/parts-ops';
import { Dropdown } from '../lds/pickers';
import { Notice } from '../lds/shell';
import { RouterLink } from '../../admin/RouterLink';
import { adminApi } from '../../services/api/admin.api.ts';
import type {
  AdminInquiryListItem,
  PageResponse,
} from '../../types/Admin.api.type.ts';
import type {
  InquiryStatus,
  InquiryType,
} from '../../types/Inquiry.api.type.ts';
import { formatDate } from '../../utils/DateUtil.ts';
import AdminInquiryDetailModal, {
  INQUIRY_STATUS,
  INQUIRY_TYPE,
  InquiryStatusBadge,
  InquiryTypeBadge,
  inquiryTypeLabel,
} from './AdminInquiryDetailModal.tsx';

const PAGE_SIZE = 10;
const OPEN_PARAM = 'inquiry';

const TYPE_OPTIONS = [
  { value: 'ALL', label: '전체 유형' },
  ...Object.entries(INQUIRY_TYPE).map(([value, t]) => ({
    value,
    label: t.label,
  })),
];
const STATUS_OPTIONS = [
  { value: 'ALL', label: '전체 상태' },
  ...Object.entries(INQUIRY_STATUS).map(([value, t]) => ({
    value,
    label: t.label,
  })),
];

const COLUMNS: TableColumn<AdminInquiryListItem>[] = [
  { key: 'title', label: '제목', strong: true, cell: (q) => q.title },
  { key: 'id', label: '번호', faint: true, cell: (q) => `#${q.inquiryId}` },
  { key: 'user', label: '사용자', cell: (q) => q.nickname },
  {
    key: 'type',
    label: '유형',
    cell: (q) => <InquiryTypeBadge type={q.inquiryType} />,
  },
  {
    key: 'status',
    label: '상태',
    cell: (q) => <InquiryStatusBadge status={q.inquiryStatus} />,
  },
  {
    key: 'replies',
    label: '답변',
    num: true,
    cell: (q) => String(q.replyCount),
  },
  {
    key: 'date',
    label: '등록일',
    faint: true,
    cell: (q) => formatDate(q.regDateTime),
  },
];

/**
 * 어드민 문의 관리
 * - 서버 쪽 유형 · 상태 거르기 · 검색 · 쪽 넘기기(10개씩)
 * - 상태 · 유형별 숫자는 지금 쪽 기준(옛 화면과 같음)
 */
const AdminInquiryManagement = () => {
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [filterType, setFilterType] = useState<InquiryType | 'ALL'>('ALL');
  const [filterStatus, setFilterStatus] = useState<InquiryStatus | 'ALL'>(
    'ALL'
  );
  const [page, setPage] = useState<number>(0);
  const [params, setParams] = useSearchParams();

  const openId = Number(params.get(OPEN_PARAM));
  const selectedInquiryId =
    Number.isInteger(openId) && openId > 0 ? openId : null;
  // 닫히는 동안(모달이 내려가는 동안)에도 마지막 문의를 그린다
  const [shownId, setShownId] = useState<number | null>(selectedInquiryId);
  if (selectedInquiryId !== null && selectedInquiryId !== shownId)
    setShownId(selectedInquiryId);

  const { data, isLoading, isError, refetch } = useQuery<
    PageResponse<AdminInquiryListItem>
  >({
    queryKey: ['adminInquiries', filterStatus, filterType, searchTerm, page],
    queryFn: async () => {
      const query: {
        status?: string;
        type?: string;
        search?: string;
        page: number;
        size: number;
      } = {
        page,
        size: PAGE_SIZE,
      };

      if (filterStatus !== 'ALL') {
        query.status = filterStatus;
      }
      if (filterType !== 'ALL') {
        query.type = filterType;
      }
      if (searchTerm.trim()) {
        query.search = searchTerm.trim();
      }

      const response = await adminApi.getInquiries(query);
      return response.data;
    },
  });

  const inquiryList = data?.content ?? [];
  const totalElements = data?.totalElements ?? 0;
  const totalPages = data?.totalPages ?? 0;

  const countOf = (pick: (q: AdminInquiryListItem) => boolean) =>
    inquiryList.filter(pick).length.toLocaleString();

  const handleSearch = (value: string) => {
    setSearchTerm(value);
    setPage(0);
  };

  const handleFilterTypeChange = (value: string) => {
    setFilterType(value as InquiryType | 'ALL');
    setPage(0);
  };

  const handleFilterStatusChange = (value: string) => {
    setFilterStatus(value as InquiryStatus | 'ALL');
    setPage(0);
  };

  const openHref = (q: AdminInquiryListItem) => {
    const next = new URLSearchParams(params);
    next.set(OPEN_PARAM, String(q.inquiryId));
    return `?${next.toString()}`;
  };

  const handleModalClose = () => {
    const next = new URLSearchParams(params);
    next.delete(OPEN_PARAM);
    setParams(next);
  };

  const filtered =
    filterType !== 'ALL' || filterStatus !== 'ALL' || searchTerm.trim() !== '';

  let body;
  if (isLoading) body = <Skeleton shape="table" />;
  else if (isError)
    body = (
      <Notice
        tone="danger"
        title="문의를 불러오지 못했어요"
        action={
          <Button
            color="dark"
            variant="text"
            size="small"
            onClick={() => refetch()}
          >
            다시 시도
          </Button>
        }
      />
    );
  else
    body = (
      <Card padding="none">
        <ListTable
          caption="문의 목록"
          columns={COLUMNS}
          rows={inquiryList}
          rowKey={(q) => String(q.inquiryId)}
          rowHref={openHref}
          narrow={(q) => ({
            title: q.title,
            meta: [
              q.nickname,
              inquiryTypeLabel(q.inquiryType),
              formatDate(q.regDateTime),
            ].join(' · '),
            trailing: <InquiryStatusBadge status={q.inquiryStatus} />,
          })}
          empty={filtered ? '조건에 맞는 문의가 없어요' : '아직 문의가 없어요'}
          linkAs={RouterLink}
        />
      </Card>
    );

  return (
    <PageStack>
      <PageHead title="문의" />

      <TileGrid>
        <ValueTile label="전체 문의" value={totalElements.toLocaleString()} />
        <ValueTile
          label="접수"
          value={countOf((q) => q.inquiryStatus === 'RECEIVED')}
          meta="이 쪽 기준"
        />
        <ValueTile
          label="진행 중"
          value={countOf((q) => q.inquiryStatus === 'IN_PROGRESS')}
          meta="이 쪽 기준"
        />
        <ValueTile
          label="답변 완료"
          value={countOf((q) => q.inquiryStatus === 'ANSWERED')}
          meta="이 쪽 기준"
        />
      </TileGrid>

      <TileGrid columns={3}>
        <ValueTile
          label="개선 요청"
          value={countOf((q) => q.inquiryType === 'IMPROVEMENT')}
          meta="이 쪽 기준"
        />
        <ValueTile
          label="질문"
          value={countOf((q) => q.inquiryType === 'QUESTION')}
          meta="이 쪽 기준"
        />
        <ValueTile
          label="버그 제보"
          value={countOf((q) => q.inquiryType === 'BUG')}
          meta="이 쪽 기준"
        />
      </TileGrid>

      <FilterBar
        label="문의 거르기"
        picks={[
          <Dropdown
            key="type"
            id="inquiry-type"
            label="유형"
            ariaLabel="유형"
            options={TYPE_OPTIONS}
            value={filterType}
            onChange={handleFilterTypeChange}
          />,
          <Dropdown
            key="status"
            id="inquiry-filter-status"
            label="상태"
            ariaLabel="상태"
            options={STATUS_OPTIONS}
            value={filterStatus}
            onChange={handleFilterStatusChange}
          />,
        ]}
        search={
          <SearchInput
            aria-label="제목 · 내용 · 사용자 찾기"
            placeholder="제목 · 내용 · 사용자 찾기"
            value={searchTerm}
            onChange={(e) => handleSearch(e.target.value)}
          />
        }
      />

      {body}

      {totalPages > 1 ? (
        <StatePager
          page={page + 1}
          pageSize={PAGE_SIZE}
          total={totalElements}
          onPage={(p) => setPage(p - 1)}
        />
      ) : null}

      {shownId !== null ? (
        <AdminInquiryDetailModal
          inquiryId={shownId}
          open={selectedInquiryId !== null}
          onClose={handleModalClose}
        />
      ) : null}
    </PageStack>
  );
};

export default AdminInquiryManagement;
