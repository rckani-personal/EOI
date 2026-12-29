'use client';
import { useMemo, useState, type ReactNode } from 'react';
import { ArrowDown, ArrowRight, Bookmark, Check, ChevronDown, Menu, Search, X } from 'lucide-react';
import { library, libraryBySlug, categories, regions } from '@/lib/library';
import { guideImage } from '@/lib/guide-images';
import AdSlot from '@/components/AdSlot';
import NewsletterBand from '@/components/NewsletterBand';
import LogoMark from '@/components/LogoMark';

const PAGE_SIZE = 24;

const img = (id: string, w = 1200) =>
