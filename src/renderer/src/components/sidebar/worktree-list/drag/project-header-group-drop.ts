import { getLogicalRepoOrderRankById } from '../../../../../../shared/sidebar-list/sections/project-section-order'
import type { Repo } from '../../../../../../shared/repository/repo-types'
import {
  getProjectGroupOrderForSidebarDrop,
  type ProjectHeaderDragBucketKey,
  type ProjectHeaderDragRect
} from './project-header-drop'
import type { ProjectGroupHeaderDragRect } from './project-group-header-drop'

const DROP_INDICATOR_GAP_PX = 4

export type RepoHeaderGroupDrop = {
  targetGroupId: string | null
  order: number
  dropIndicatorY: number | null
  highlightGroupId: string | null
}

function groupSectionBottom(rect: ProjectGroupHeaderDragRect): number {
  return Math.max(rect.bottom, rect.sectionBottom ?? rect.bottom)
}

function repoSectionBottom(rect: ProjectHeaderDragRect): number {
  return Math.max(rect.bottom, rect.sectionBottom ?? rect.bottom)
}

/**
 * Dropping a project header onto another project group — or onto the ungrouped area below the
 * groups — moves it into that group instead of reordering only inside its current group.
 * Returns null when the pointer stays inside the project's own group/bucket, letting the normal
 * in-bucket reorder handle it.
 */
export function computeRepoHeaderGroupDrop(args: {
  localY: number
  scrollTop: number
  contentBottom?: number
  draggedRepo: Repo
  repoRects: readonly ProjectHeaderDragRect[]
  groupRects: readonly ProjectGroupHeaderDragRect[]
  sidebarRepoHeaderIdsByBucket: ReadonlyMap<ProjectHeaderDragBucketKey, readonly string[]>
  repoById: ReadonlyMap<string, Repo>
  liveRepos: readonly Repo[]
}): RepoHeaderGroupDrop | null {
  const { localY, draggedRepo } = args
  if (localY < 0) {
    return null
  }
  if (args.contentBottom !== undefined && localY > args.contentBottom) {
    return null
  }
  const draggedGroupId = draggedRepo.projectGroupId ?? null
  const groupHits = args.groupRects
    .filter((rect) => localY >= rect.top && localY <= groupSectionBottom(rect))
    .sort((left, right) => groupSectionBottom(left) - groupSectionBottom(right))
  const groupHit = groupHits[0]
  if (groupHit) {
    if (groupHit.groupId === draggedGroupId) {
      return null
    }
    return computeGroupBucketDrop({
      ...args,
      targetGroupId: groupHit.groupId,
      bucketKey: `group:${groupHit.groupId}`,
      groupRect: groupHit
    })
  }
  if (draggedGroupId === null) {
    return null
  }
  const lastGroupBottom = args.groupRects.reduce(
    (bottom, rect) => Math.max(bottom, groupSectionBottom(rect)),
    Number.NEGATIVE_INFINITY
  )
  // Outside every group section: dropping back into the ungrouped area moves the project out.
  return computeGroupBucketDrop({
    ...args,
    targetGroupId: null,
    bucketKey: 'ungrouped',
    groupRect: null,
    ungroupedFallbackY:
      Number.isFinite(lastGroupBottom) && lastGroupBottom >= 0 ? lastGroupBottom : null
  })
}

function computeGroupBucketDrop(args: {
  localY: number
  scrollTop: number
  draggedRepo: Repo
  repoRects: readonly ProjectHeaderDragRect[]
  groupRects: readonly ProjectGroupHeaderDragRect[]
  sidebarRepoHeaderIdsByBucket: ReadonlyMap<ProjectHeaderDragBucketKey, readonly string[]>
  repoById: ReadonlyMap<string, Repo>
  liveRepos: readonly Repo[]
  targetGroupId: string | null
  bucketKey: ProjectHeaderDragBucketKey
  groupRect: ProjectGroupHeaderDragRect | null
  ungroupedFallbackY?: number | null
}): RepoHeaderGroupDrop | null {
  const rects = args.repoRects
    .filter((rect) => rect.bucketKey === args.bucketKey)
    .slice()
    .sort((left, right) => left.top - right.top)
  const ids =
    args.sidebarRepoHeaderIdsByBucket.get(args.bucketKey) ?? rects.map((rect) => rect.repoId)
  const siblings = ids
    .map((id) => args.repoById.get(id))
    .filter((repo): repo is Repo => repo !== undefined)
  const hovered = rects.find((rect) => args.localY >= rect.top && args.localY <= rect.bottom)
  let dropIndex: number
  let indicatorY: number | null
  if (hovered) {
    const mid = (hovered.top + hovered.bottom) / 2
    dropIndex = args.localY < mid ? hovered.headerIndex : hovered.headerIndex + 1
    const nextRect =
      args.localY < mid ? hovered : rects.find((rect) => rect.headerIndex >= dropIndex)
    indicatorY = nextRect
      ? nextRect.top - DROP_INDICATOR_GAP_PX
      : repoSectionBottom(hovered) + DROP_INDICATOR_GAP_PX
  } else if (args.targetGroupId === null && rects.length > 0) {
    // Ungrouped projects can sit between groups, so insert by pointer position among them.
    const insertBefore = rects.find((rect) => args.localY < (rect.top + rect.bottom) / 2)
    dropIndex = insertBefore ? insertBefore.headerIndex : rects.length
    indicatorY = insertBefore
      ? Math.max(0, insertBefore.top - DROP_INDICATOR_GAP_PX)
      : repoSectionBottom(rects.at(-1)!) + DROP_INDICATOR_GAP_PX
  } else {
    // Between projects or on empty group space: append after the group's last project.
    dropIndex = siblings.length
    const lastRect = rects.at(-1)
    if (lastRect) {
      indicatorY = repoSectionBottom(lastRect) + DROP_INDICATOR_GAP_PX
    } else if (args.groupRect) {
      indicatorY = groupSectionBottom(args.groupRect) + DROP_INDICATOR_GAP_PX
    } else {
      indicatorY =
        args.ungroupedFallbackY !== undefined && args.ungroupedFallbackY !== null
          ? args.ungroupedFallbackY + DROP_INDICATOR_GAP_PX
          : null
    }
  }
  const repoOrderRankById = getLogicalRepoOrderRankById(args.liveRepos.map((repo) => repo.id))
  const order = getProjectGroupOrderForSidebarDrop({
    siblings,
    dropIndex: Math.max(0, Math.min(dropIndex, siblings.length)),
    repoOrderRankById
  })
  return {
    targetGroupId: args.targetGroupId,
    order,
    dropIndicatorY: indicatorY === null ? null : Math.max(args.scrollTop, Math.round(indicatorY)),
    highlightGroupId: args.targetGroupId
  }
}
