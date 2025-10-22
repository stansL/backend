-- Migration: Add additional_interest column to kitty_loan table
-- Date: October 14, 2025
-- Purpose: Track accumulated interest for overdue loans beyond original term

USE fonbvwsf_decasoft;

-- Add the additional_interest column
ALTER TABLE kitty_loan 
ADD COLUMN additional_interest DECIMAL(15,2) DEFAULT 0.00 
COMMENT 'Accumulated interest for months beyond original loan term';

-- Verify the column was added
DESCRIBE kitty_loan;

-- Show sample of updated table structure
SELECT id, loan_id, principal_amount, interest_amount, additional_interest, status 
FROM kitty_loan 
LIMIT 5;