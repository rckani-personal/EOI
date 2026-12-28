-- Account store on managed MySQL: add fields the JSON account record needs.
-- Additive and non-destructive for the existing account tables.

-- User: email verification flag, account status and soft delete tombstone.
ALTER TABLE `User`
    ADD COLUMN `emailVerified` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `status` VARCHAR(191) NOT NULL DEFAULT 'active',
    ADD COLUMN `deletedAt` DATETIME(3) NULL;

-- A provider sign-in with an unverified email can create a separate account that
-- reuses the same email address, so email is indexed but not unique.
DROP INDEX `User_email_key` ON `User`;
CREATE INDEX `User_email_idx` ON `User`(`email`);

-- UserProfile: profile contact email, preferred languages and regions.
-- photoUrl holds uploaded avatars up to 512 KB, so it must be LONGTEXT.
ALTER TABLE `UserProfile`
    MODIFY COLUMN `photoUrl` LONGTEXT NULL,
    ADD COLUMN `email` VARCHAR(191) NULL,
    ADD COLUMN `preferredLanguages` TEXT NULL,
    ADD COLUMN `regions` TEXT NULL;

-- Magazine: ordered story slugs for reader magazines.
ALTER TABLE `Magazine`
    ADD COLUMN `storySlugs` TEXT NULL;

-- NewsletterSubscription: subscription state, newsletter list, email preference and audit trail.
ALTER TABLE `NewsletterSubscription`
    ADD COLUMN `subscribed` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `newsletters` TEXT NULL,
    ADD COLUMN `emailPreferences` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `audit` TEXT NULL;

-- CreateTable
CREATE TABLE `UserEventActivity` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `kind` VARCHAR(191) NOT NULL,
    `value` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `UserEventActivity_userId_kind_idx`(`userId`, `kind`),
    UNIQUE INDEX `UserEventActivity_userId_kind_value_key`(`userId`, `kind`, `value`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `UserStoryView` (
    `userId` VARCHAR(191) NOT NULL,
    `storySlug` VARCHAR(191) NOT NULL,
    `viewedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `UserStoryView_userId_viewedAt_idx`(`userId`, `viewedAt`),
    PRIMARY KEY (`userId`, `storySlug`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `UserEventActivity` ADD CONSTRAINT `UserEventActivity_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `UserStoryView` ADD CONSTRAINT `UserStoryView_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
