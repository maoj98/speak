import { Router, Request, Response } from 'express';
import { generate24hStats, filterStats, aggregateStats } from '../../src/mock/stats';

const router = Router();

interface StatsQuery {
  model?: string;
  timeRange?: string;
}

let cachedStats = generate24hStats();
let lastRefresh = Date.now();

function refreshStatsIfNeeded() {
  if (Date.now() - lastRefresh > 5000) {
    cachedStats = generate24hStats();
    lastRefresh = Date.now();
  }
}

router.get('/stats', (req: Request<unknown, unknown, unknown, StatsQuery>, res: Response) => {
  try {
    refreshStatsIfNeeded();

    const { model, timeRange } = req.query;
    const timeRangeMs = timeRange ? parseInt(timeRange) : 24 * 60 * 60 * 1000;

    const filtered = filterStats(cachedStats, {
      model: model || undefined,
      timeRange: timeRangeMs,
    });

    const summary = aggregateStats(filtered);

    res.json({
      success: true,
      timestamp: Date.now(),
      timeRange: `${Math.round(timeRangeMs / (1000 * 60 * 60))}h`,
      filter: {
        model: model || null,
      },
      summary,
      data: filtered,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Internal server error',
      timestamp: Date.now(),
    });
  }
});

export default router;
