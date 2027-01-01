-- Central Administration Console: RBAC, editorial workflow, event sources,
-- partner/affiliate tracking, newsletter campaigns, moderation, integrations,
-- AI operations and homepage placements. Additive and non-destructive.

-- AdminAuditLog: request context columns.
ALTER TABLE `AdminAuditLog`
    ADD COLUMN `ipAddress` VARCHAR(64) NULL,
    ADD COLUMN `userAgent` VARCHAR(255) NULL;

-- Article: SEO, source attribution and original-content fields.
ALTER TABLE `Article`
    ADD COLUMN `seoTitle` VARCHAR(191) NULL,
    ADD COLUMN `seoDescription` TEXT NULL,
    ADD COLUMN `sourceUrl` TEXT NULL,
    ADD COLUMN `originalPublishedAt` DATETIME(3) NULL,
    ADD COLUMN `attribution` TEXT NULL,
    ADD COLUMN `isOriginal` BOOLEAN NOT NULL DEFAULT true;

-- Event: approval, feature, price and official source fields.
ALTER TABLE `Event`
    ADD COLUMN `approvalStatus` VARCHAR(191) NOT NULL DEFAULT 'approved',
    ADD COLUMN `isFeatured` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `price` VARCHAR(191) NULL,
    ADD COLUMN `currency` VARCHAR(191) NULL,
    ADD COLUMN `officialSourceUrl` TEXT NULL;

CREATE INDEX `Event_approvalStatus_startAt_idx` ON `Event`(`approvalStatus`, `startAt`);
CREATE INDEX `Event_isFeatured_idx` ON `Event`(`isFeatured`);

-- AffiliatePartner: partner profile fields.
ALTER TABLE `AffiliatePartner`
    ADD COLUMN `website` VARCHAR(191) NULL,
    ADD COLUMN `contactEmail` VARCHAR(191) NULL,
    ADD COLUMN `country` VARCHAR(191) NULL,
    ADD COLUMN `notes` TEXT NULL;

-- ContentSource: taxonomy mapping and last run status.
ALTER TABLE `ContentSource`
    ADD COLUMN `categoryId` VARCHAR(191) NULL,
    ADD COLUMN `languageId` VARCHAR(191) NULL,
    ADD COLUMN `regionId` VARCHAR(191) NULL,
    ADD COLUMN `lastStatus` VARCHAR(191) NULL,
    ADD COLUMN `lastError` TEXT NULL;

-- AdminRole
CREATE TABLE `AdminRole` (
    `id` VARCHAR(191) NOT NULL,
    `key` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `description` TEXT NULL,
    `isSystem` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    UNIQUE INDEX `AdminRole_key_key`(`key`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AdminPermission
CREATE TABLE `AdminPermission` (
    `id` VARCHAR(191) NOT NULL,
    `key` VARCHAR(191) NOT NULL,
    `module` VARCHAR(191) NOT NULL,
    `action` VARCHAR(191) NOT NULL,
    `description` VARCHAR(191) NULL,
    UNIQUE INDEX `AdminPermission_key_key`(`key`),
    INDEX `AdminPermission_module_idx`(`module`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AdminRolePermission
CREATE TABLE `AdminRolePermission` (
    `roleId` VARCHAR(191) NOT NULL,
    `permissionId` VARCHAR(191) NOT NULL,
    INDEX `AdminRolePermission_permissionId_idx`(`permissionId`),
    PRIMARY KEY (`roleId`, `permissionId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AdminUserRole
CREATE TABLE `AdminUserRole` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `roleId` VARCHAR(191) NOT NULL,
    `assignedBy` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    UNIQUE INDEX `AdminUserRole_userId_roleId_key`(`userId`, `roleId`),
    INDEX `AdminUserRole_roleId_idx`(`roleId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- EditorialWorkflow
CREATE TABLE `EditorialWorkflow` (
    `id` VARCHAR(191) NOT NULL,
    `articleId` VARCHAR(191) NOT NULL,
    `status` VARCHAR(191) NOT NULL,
    `note` TEXT NULL,
    `actorId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    INDEX `EditorialWorkflow_articleId_createdAt_idx`(`articleId`, `createdAt` DESC),
    INDEX `EditorialWorkflow_status_createdAt_idx`(`status`, `createdAt` DESC),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- EventSource
CREATE TABLE `EventSource` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `kind` VARCHAR(191) NOT NULL DEFAULT 'eventbrite',
    `feedUrl` VARCHAR(191) NULL,
    `isEnabled` BOOLEAN NOT NULL DEFAULT true,
    `pollIntervalMins` INTEGER NOT NULL DEFAULT 60,
    `lastSyncAt` DATETIME(3) NULL,
    `lastSuccessAt` DATETIME(3) NULL,
    `lastFailureAt` DATETIME(3) NULL,
    `lastError` TEXT NULL,
    `consecutiveErrors` INTEGER NOT NULL DEFAULT 0,
    `quotaLimit` INTEGER NULL,
    `quotaUsed` INTEGER NULL,
    `quotaResetAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    INDEX `EventSource_isEnabled_lastSyncAt_idx`(`isEnabled`, `lastSyncAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- EventIngestionJob
CREATE TABLE `EventIngestionJob` (
    `id` VARCHAR(191) NOT NULL,
    `sourceId` VARCHAR(191) NOT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'queued',
    `attempts` INTEGER NOT NULL DEFAULT 0,
    `startedAt` DATETIME(3) NULL,
    `finishedAt` DATETIME(3) NULL,
    `itemsRead` INTEGER NOT NULL DEFAULT 0,
    `itemsAccepted` INTEGER NOT NULL DEFAULT 0,
    `itemsRejected` INTEGER NOT NULL DEFAULT 0,
    `itemsDuplicate` INTEGER NOT NULL DEFAULT 0,
    `error` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    INDEX `EventIngestionJob_sourceId_createdAt_idx`(`sourceId`, `createdAt` DESC),
    INDEX `EventIngestionJob_status_createdAt_idx`(`status`, `createdAt` DESC),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AffiliateLink
CREATE TABLE `AffiliateLink` (
    `id` VARCHAR(191) NOT NULL,
    `partnerId` VARCHAR(191) NOT NULL,
    `eventId` VARCHAR(191) NULL,
    `label` VARCHAR(191) NOT NULL,
    `targetUrl` TEXT NOT NULL,
    `trackingUrl` TEXT NOT NULL,
    `campaign` VARCHAR(191) NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    INDEX `AffiliateLink_partnerId_isActive_idx`(`partnerId`, `isActive`),
    INDEX `AffiliateLink_eventId_idx`(`eventId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AffiliateConversion
CREATE TABLE `AffiliateConversion` (
    `id` VARCHAR(191) NOT NULL,
    `partnerId` VARCHAR(191) NOT NULL,
    `linkId` VARCHAR(191) NULL,
    `eventId` VARCHAR(191) NULL,
    `externalId` VARCHAR(191) NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'pending',
    `amount` DECIMAL(12, 2) NOT NULL DEFAULT 0,
    `currency` VARCHAR(191) NOT NULL DEFAULT 'INR',
    `exchangeRate` DECIMAL(18, 8) NULL,
    `baseAmount` DECIMAL(12, 2) NULL,
    `exchangeRateSource` VARCHAR(191) NULL,
    `exchangeRateAt` DATETIME(3) NULL,
    `note` TEXT NULL,
    `occurredAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `verifiedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    UNIQUE INDEX `AffiliateConversion_partnerId_externalId_key`(`partnerId`, `externalId`),
    INDEX `AffiliateConversion_partnerId_status_idx`(`partnerId`, `status`),
    INDEX `AffiliateConversion_occurredAt_idx`(`occurredAt`),
    INDEX `AffiliateConversion_eventId_idx`(`eventId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CommissionRecord
CREATE TABLE `CommissionRecord` (
    `id` VARCHAR(191) NOT NULL,
    `conversionId` VARCHAR(191) NOT NULL,
    `partnerId` VARCHAR(191) NOT NULL,
    `amount` DECIMAL(12, 2) NOT NULL DEFAULT 0,
    `currency` VARCHAR(191) NOT NULL DEFAULT 'INR',
    `status` VARCHAR(191) NOT NULL DEFAULT 'pending',
    `approvedAt` DATETIME(3) NULL,
    `paidAt` DATETIME(3) NULL,
    `payoutRef` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    UNIQUE INDEX `CommissionRecord_conversionId_key`(`conversionId`),
    INDEX `CommissionRecord_partnerId_status_idx`(`partnerId`, `status`),
    INDEX `CommissionRecord_status_createdAt_idx`(`status`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- NewsletterCampaign
CREATE TABLE `NewsletterCampaign` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `subject` VARCHAR(191) NOT NULL,
    `preheader` VARCHAR(191) NULL,
    `template` VARCHAR(191) NOT NULL DEFAULT 'editorial_digest',
    `segment` VARCHAR(191) NOT NULL DEFAULT 'all_subscribers',
    `body` TEXT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'draft',
    `scheduledAt` DATETIME(3) NULL,
    `sentAt` DATETIME(3) NULL,
    `createdById` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    INDEX `NewsletterCampaign_status_scheduledAt_idx`(`status`, `scheduledAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- NewsletterDelivery
CREATE TABLE `NewsletterDelivery` (
    `id` VARCHAR(191) NOT NULL,
    `campaignId` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'queued',
    `error` TEXT NULL,
    `sentAt` DATETIME(3) NULL,
    `openedAt` DATETIME(3) NULL,
    `clickedAt` DATETIME(3) NULL,
    `bouncedAt` DATETIME(3) NULL,
    `unsubscribedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    UNIQUE INDEX `NewsletterDelivery_campaignId_email_key`(`campaignId`, `email`),
    INDEX `NewsletterDelivery_campaignId_status_idx`(`campaignId`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- ModerationCase
CREATE TABLE `ModerationCase` (
    `id` VARCHAR(191) NOT NULL,
    `kind` VARCHAR(191) NOT NULL,
    `targetType` VARCHAR(191) NOT NULL,
    `targetId` VARCHAR(191) NULL,
    `targetLabel` VARCHAR(191) NULL,
    `summary` TEXT NOT NULL,
    `reporterEmail` VARCHAR(191) NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'open',
    `priority` VARCHAR(191) NOT NULL DEFAULT 'normal',
    `assignedToId` VARCHAR(191) NULL,
    `resolution` TEXT NULL,
    `resolvedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    INDEX `ModerationCase_status_priority_createdAt_idx`(`status`, `priority`, `createdAt` DESC),
    INDEX `ModerationCase_kind_idx`(`kind`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- IntegrationConfiguration
CREATE TABLE `IntegrationConfiguration` (
    `id` VARCHAR(191) NOT NULL,
    `key` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `category` VARCHAR(191) NOT NULL,
    `provider` VARCHAR(191) NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'not_configured',
    `isEnabled` BOOLEAN NOT NULL DEFAULT false,
    `config` JSON NULL,
    `lastCheckedAt` DATETIME(3) NULL,
    `lastSuccessAt` DATETIME(3) NULL,
    `lastError` TEXT NULL,
    `updatedAt` DATETIME(3) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    UNIQUE INDEX `IntegrationConfiguration_key_key`(`key`),
    INDEX `IntegrationConfiguration_category_idx`(`category`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AiPromptVersion
CREATE TABLE `AiPromptVersion` (
    `id` VARCHAR(191) NOT NULL,
    `feature` VARCHAR(191) NOT NULL,
    `version` INTEGER NOT NULL,
    `provider` VARCHAR(191) NOT NULL,
    `model` VARCHAR(191) NOT NULL,
    `prompt` TEXT NOT NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT false,
    `createdById` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    UNIQUE INDEX `AiPromptVersion_feature_version_key`(`feature`, `version`),
    INDEX `AiPromptVersion_feature_isActive_idx`(`feature`, `isActive`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AiRequestLog
CREATE TABLE `AiRequestLog` (
    `id` VARCHAR(191) NOT NULL,
    `feature` VARCHAR(191) NOT NULL,
    `provider` VARCHAR(191) NOT NULL,
    `model` VARCHAR(191) NOT NULL,
    `promptVersionId` VARCHAR(191) NULL,
    `articleId` VARCHAR(191) NULL,
    `eventId` VARCHAR(191) NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'ok',
    `costUsd` DECIMAL(12, 6) NULL,
    `latencyMs` INTEGER NULL,
    `error` TEXT NULL,
    `outputExcerpt` TEXT NULL,
    `qualityScore` INTEGER NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    INDEX `AiRequestLog_feature_createdAt_idx`(`feature`, `createdAt` DESC),
    INDEX `AiRequestLog_status_createdAt_idx`(`status`, `createdAt` DESC),
    INDEX `AiRequestLog_promptVersionId_idx`(`promptVersionId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- HomepagePlacement
CREATE TABLE `HomepagePlacement` (
    `id` VARCHAR(191) NOT NULL,
    `slot` VARCHAR(191) NOT NULL,
    `articleId` VARCHAR(191) NULL,
    `eventId` VARCHAR(191) NULL,
    `title` VARCHAR(191) NULL,
    `linkUrl` VARCHAR(191) NULL,
    `priority` INTEGER NOT NULL DEFAULT 0,
    `startsAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `endsAt` DATETIME(3) NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    INDEX `HomepagePlacement_slot_isActive_priority_idx`(`slot`, `isActive`, `priority`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Foreign keys
ALTER TABLE `AdminRolePermission` ADD CONSTRAINT `AdminRolePermission_roleId_fkey` FOREIGN KEY (`roleId`) REFERENCES `AdminRole`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `AdminRolePermission` ADD CONSTRAINT `AdminRolePermission_permissionId_fkey` FOREIGN KEY (`permissionId`) REFERENCES `AdminPermission`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `AdminUserRole` ADD CONSTRAINT `AdminUserRole_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `AdminUserRole` ADD CONSTRAINT `AdminUserRole_roleId_fkey` FOREIGN KEY (`roleId`) REFERENCES `AdminRole`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `EditorialWorkflow` ADD CONSTRAINT `EditorialWorkflow_articleId_fkey` FOREIGN KEY (`articleId`) REFERENCES `Article`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `EventIngestionJob` ADD CONSTRAINT `EventIngestionJob_sourceId_fkey` FOREIGN KEY (`sourceId`) REFERENCES `EventSource`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `AffiliateLink` ADD CONSTRAINT `AffiliateLink_partnerId_fkey` FOREIGN KEY (`partnerId`) REFERENCES `AffiliatePartner`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `AffiliateLink` ADD CONSTRAINT `AffiliateLink_eventId_fkey` FOREIGN KEY (`eventId`) REFERENCES `Event`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `AffiliateConversion` ADD CONSTRAINT `AffiliateConversion_partnerId_fkey` FOREIGN KEY (`partnerId`) REFERENCES `AffiliatePartner`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `AffiliateConversion` ADD CONSTRAINT `AffiliateConversion_eventId_fkey` FOREIGN KEY (`eventId`) REFERENCES `Event`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `CommissionRecord` ADD CONSTRAINT `CommissionRecord_conversionId_fkey` FOREIGN KEY (`conversionId`) REFERENCES `AffiliateConversion`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `CommissionRecord` ADD CONSTRAINT `CommissionRecord_partnerId_fkey` FOREIGN KEY (`partnerId`) REFERENCES `AffiliatePartner`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `NewsletterDelivery` ADD CONSTRAINT `NewsletterDelivery_campaignId_fkey` FOREIGN KEY (`campaignId`) REFERENCES `NewsletterCampaign`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `AiRequestLog` ADD CONSTRAINT `AiRequestLog_promptVersionId_fkey` FOREIGN KEY (`promptVersionId`) REFERENCES `AiPromptVersion`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
