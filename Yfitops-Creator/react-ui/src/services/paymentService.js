import axiosInstance from './axiosConfig';

/**
 * Payment Service for handling subscription payments
 */
export const PaymentService = {
    /**
     * Process PayPal payment and upgrade user to premium
     * @param {Object} paymentData - Payment data from PayPal
     * @returns {Promise<Object>} Result of the payment processing
     */
    processPayPalPayment: async (paymentData) => {
        try {
            const response = await axiosInstance.post('/payments/paypal/process', {
                order_id: paymentData.orderID,
                payment_id: paymentData.paymentID,
                status: paymentData.status,
                amount: paymentData.amount,
                currency: paymentData.currency,
                payer_info: {
                    email: paymentData.payer?.email_address || '',
                    name: paymentData.payer?.name || {},
                    payer_id: paymentData.payer?.payer_id || ''
                }
            });

            return response.data;
        } catch (error) {
            console.error('Error processing PayPal payment:', error);
            throw new Error(
                error.response?.data?.message || 'Failed to process payment'
            );
        }
    },

    /**
     * Get user's subscription status
     * @returns {Promise<Object>} User's subscription details
     */
    getSubscriptionStatus: async () => {
        try {
            const response = await axiosInstance.get('/subscriptions/status');
            return response.data;
        } catch (error) {
            console.error('Error fetching subscription status:', error);
            throw new Error(
                error.response?.data?.message || 'Failed to fetch subscription status'
            );
        }
    },

    /**
     * Get payment history
     * @returns {Promise<Object>} User's payment history
     */
    getPaymentHistory: async () => {
        try {
            const response = await axiosInstance.get('/payments/history');
            return response.data;
        } catch (error) {
            console.error('Error fetching payment history:', error);
            throw new Error(
                error.response?.data?.message || 'Failed to fetch payment history'
            );
        }
    },

    /**
     * Cancel subscription
     * @returns {Promise<Object>} Result of subscription cancellation
     */
    cancelSubscription: async () => {
        try {
            const response = await axiosInstance.post('/subscriptions/cancel');
            return response.data;
        } catch (error) {
            console.error('Error cancelling subscription:', error);
            throw new Error(
                error.response?.data?.message || 'Failed to cancel subscription'
            );
        }
    }
};

export default PaymentService;
