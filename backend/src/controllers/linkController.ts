import { Request, Response } from 'express';
import mongoose, { HydratedDocument } from 'mongoose';
import Link, { ILink } from '../models/Link';
import { generateCode } from '../utils/generateCode';

const CUSTOM_ALIAS_REGEX = /^[a-zA-Z0-9_-]{3,30}$/;
const RESERVED_ALIASES = new Set([
  'api',
  'health',
  'admin',
  'login',
  'signup',
  'dashboard',
  'favicon.ico',
]);
const MAX_CODE_GENERATION_ATTEMPTS = 5;

const buildShortUrl = (req: Request, shortCode: string): string => {
  const publicBase = process.env.PUBLIC_BASE_URL?.replace(/\/+$/, '');
  if (publicBase) return `${publicBase}/${shortCode}`;
  const host = req.get('host') || 'localhost:5000';
  return `${req.protocol}://${host}/${shortCode}`;
};

const formatLink = (req: Request, link: HydratedDocument<ILink>) => ({
  id: link._id.toString(),
  originalUrl: link.longUrl,
  shortCode: link.shortCode,
  shortUrl: buildShortUrl(req, link.shortCode),
  clicks: link.clicks,
  expiresAt: link.expiryDate ?? null,
  createdAt: link.createdAt,
});

const isDuplicateKeyError = (error: unknown): boolean => {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: unknown }).code === 11000
  );
};

const isLinkExpired = (expiryDate?: Date | null): boolean => {
  return Boolean(expiryDate && new Date(expiryDate).getTime() <= Date.now());
};

export const shortenLink = async (req: Request, res: Response): Promise<void> => {
  try {
    const { originalUrl, customAlias, expiresAt } = req.body ?? {};

    if (typeof originalUrl !== 'string' || !originalUrl.trim()) {
      res.status(400).json({
        success: false,
        message: 'originalUrl is required',
      });
      return;
    }

    const trimmedUrl = originalUrl.trim();
    let parsedUrl: URL;
    try {
      parsedUrl = new URL(trimmedUrl);
    } catch {
      res.status(400).json({
        success: false,
        message: 'originalUrl must be a valid URL',
      });
      return;
    }

    if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
      res.status(400).json({
        success: false,
        message: 'Only http and https URLs are allowed',
      });
      return;
    }

    let parsedExpiryDate: Date | null = null;
    if (expiresAt !== undefined && expiresAt !== null && expiresAt !== '') {
      if (typeof expiresAt !== 'string' && !(expiresAt instanceof Date)) {
        res.status(400).json({
          success: false,
          message: 'expiresAt must be a valid ISO date string',
        });
        return;
      }

      const candidateDate = new Date(expiresAt);
      if (Number.isNaN(candidateDate.getTime()) || candidateDate.getTime() <= Date.now()) {
        res.status(400).json({
          success: false,
          message: 'expiresAt must be a valid future date',
        });
        return;
      }
      parsedExpiryDate = candidateDate;
    }

    const hasCustomAlias =
      customAlias !== undefined && customAlias !== null && customAlias !== '';

    if (hasCustomAlias) {
      if (typeof customAlias !== 'string') {
        res.status(400).json({
          success: false,
          message: 'customAlias must be a string',
        });
        return;
      }

      const trimmedAlias = customAlias.trim();
      if (!CUSTOM_ALIAS_REGEX.test(trimmedAlias)) {
        res.status(400).json({
          success: false,
          message:
            'customAlias must be 3 to 30 characters containing only letters, numbers, hyphens, and underscores',
        });
        return;
      }

      const normalizedAlias = trimmedAlias.toLowerCase();
      if (RESERVED_ALIASES.has(normalizedAlias)) {
        res.status(400).json({
          success: false,
          message: 'This customAlias is reserved and cannot be used',
        });
        return;
      }

      const existing = await Link.findOne({ shortCode: normalizedAlias });
      if (existing) {
        res.status(409).json({
          success: false,
          message: 'This customAlias is already in use',
        });
        return;
      }

      const createdLink = await Link.create({
        shortCode: normalizedAlias,
        longUrl: trimmedUrl,
        expiryDate: parsedExpiryDate,
      });

      res.status(201).json({
        success: true,
        data: formatLink(req, createdLink),
      });
      return;
    }

    // Retry random code generation up to 5 times if a unique key collision occurs.
    for (let attempt = 0; attempt < MAX_CODE_GENERATION_ATTEMPTS; attempt += 1) {
      const candidateCode = generateCode(6);
      if (RESERVED_ALIASES.has(candidateCode)) {
        continue;
      }

      try {
        const createdLink = await Link.create({
          shortCode: candidateCode,
          longUrl: trimmedUrl,
          expiryDate: parsedExpiryDate,
        });

        res.status(201).json({
          success: true,
          data: formatLink(req, createdLink),
        });
        return;
      } catch (error) {
        if (isDuplicateKeyError(error)) {
          continue;
        }
        throw error;
      }
    }

    res.status(500).json({
      success: false,
      message: 'Failed to generate a unique short code. Please try again.',
    });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      res.status(409).json({
        success: false,
        message: 'Short code already exists',
      });
      return;
    }

    console.error('Error creating short link:', error instanceof Error ? error.message : error);
    res.status(500).json({
      success: false,
      message: 'Failed to create short link',
    });
  }
};

export const getAllLinks = async (req: Request, res: Response): Promise<void> => {
  try {
    // Sort in JS because Azure Cosmos DB Mongo API rejects .sort() on unindexed paths.
    const links = await Link.find();
    links.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    res.json({
      success: true,
      data: links.map((link) => formatLink(req, link)),
    });
  } catch (error) {
    console.error('Error fetching links:', error instanceof Error ? error.message : error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch links',
    });
  }
};

export const getStats = async (_req: Request, res: Response): Promise<void> => {
  try {
    const links = await Link.find();

    let totalClicks = 0;
    let expiredLinks = 0;

    for (const link of links) {
      totalClicks += link.clicks || 0;
      if (isLinkExpired(link.expiryDate)) {
        expiredLinks += 1;
      }
    }

    const totalLinks = links.length;
    const activeLinks = totalLinks - expiredLinks;

    res.json({
      success: true,
      data: {
        totalLinks,
        totalClicks,
        activeLinks,
        expiredLinks,
      },
    });
  } catch (error) {
    console.error('Error fetching stats:', error instanceof Error ? error.message : error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch stats',
    });
  }
};

export const deleteLink = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = String(req.params.id ?? '').trim();

    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({
        success: false,
        message: 'Invalid link ID',
      });
      return;
    }

    const deleted = await Link.findByIdAndDelete(id);
    if (!deleted) {
      res.status(404).json({
        success: false,
        message: 'Link not found',
      });
      return;
    }

    res.json({
      success: true,
      message: 'Link deleted successfully',
    });
  } catch (error) {
    console.error('Error deleting link:', error instanceof Error ? error.message : error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete link',
    });
  }
};

export const redirectToOriginalUrl = async (req: Request, res: Response): Promise<void> => {
  try {
    const code = String(req.params.code ?? '')
      .trim()
      .toLowerCase();

    if (!code) {
      res.status(404).json({
        success: false,
        message: 'Link not found',
      });
      return;
    }

    const link = await Link.findOne({ shortCode: code });
    if (!link || !link.isActive) {
      res.status(404).json({
        success: false,
        message: 'Link not found',
      });
      return;
    }

    if (isLinkExpired(link.expiryDate)) {
      res.status(410).json({
        success: false,
        message: 'This link has expired',
      });
      return;
    }

    await Link.updateOne({ _id: link._id }, { $inc: { clicks: 1 } });
    res.redirect(302, link.longUrl);
  } catch (error) {
    console.error('Error redirecting link:', error instanceof Error ? error.message : error);
    res.status(500).json({
      success: false,
      message: 'Failed to redirect',
    });
  }
};
