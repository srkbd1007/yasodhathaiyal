import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// Debug logs to check if .env is loaded
console.log('=== Supabase Configuration Debug ===')
console.log('Supabase URL:', supabaseUrl)
console.log('Supabase Key exists:', !!supabaseAnonKey)
console.log('Supabase Key length:', supabaseAnonKey?.length || 0)
console.log('===================================')

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('ERROR: Missing Supabase environment variables!')
  console.error('Make sure .env file has VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY')
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Helper functions for common operations
export const getCustomers = async () => {
  const { data, error } = await supabase
    .from('customers')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export const getCustomerById = async (id) => {
  const { data, error } = await supabase
    .from('customers')
    .select('*')
    .eq('id', id)
    .single()
  if (error) throw error
  return data
}

export const createCustomer = async (customerData) => {
  const { data, error } = await supabase
    .from('customers')
    .insert([{ ...customerData, created_at: new Date() }])
    .select()
    .single()
  if (error) throw error
  return data
}

export const updateCustomer = async (id, customerData) => {
  const { data, error } = await supabase
    .from('customers')
    .update({ ...customerData, updated_at: new Date() })
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

export const deleteCustomer = async (id) => {
  const { error } = await supabase
    .from('customers')
    .delete()
    .eq('id', id)
  if (error) throw error
}

// Orders
export const getOrders = async () => {
  const { data, error } = await supabase
    .from('orders')
    .select('*, customers(name, phone)')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export const getOrdersByCustomer = async (customerId) => {
  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .eq('customer_id', customerId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export const createOrder = async (orderData) => {
  console.log('Creating order with data:', orderData)
  const { data, error } = await supabase
    .from('orders')
    .insert([{ ...orderData, created_at: new Date() }])
    .select()
    .single()
  if (error) {
    console.error('Error creating order:', error)
    throw error
  }
  console.log('Order created successfully:', data)
  return data
}

export const updateOrder = async (id, orderData) => {
  const { data, error } = await supabase
    .from('orders')
    .update({ ...orderData, updated_at: new Date() })
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

// Measurements
export const getMeasurements = async (customerId) => {
  const { data, error } = await supabase
    .from('measurements')
    .select('*')
    .eq('customer_id', customerId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export const createMeasurement = async (measurementData) => {
  const { data, error } = await supabase
    .from('measurements')
    .insert([{ ...measurementData, created_at: new Date() }])
    .select()
    .single()
  if (error) throw error
  return data
}

export const updateMeasurement = async (id, measurementData) => {
  const { data, error } = await supabase
    .from('measurements')
    .update({ ...measurementData, updated_at: new Date() })
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

export const deleteMeasurement = async (id) => {
  const { error } = await supabase
    .from('measurements')
    .delete()
    .eq('id', id)
  if (error) throw error
}

// Payments
export const getPayments = async () => {
  const { data, error } = await supabase
    .from('payments')
    .select('*, customers(name), orders(order_number)')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export const createPayment = async (paymentData) => {
  const { data, error } = await supabase
    .from('payments')
    .insert([{ ...paymentData, created_at: new Date() }])
    .select()
    .single()
  if (error) throw error
  return data
}

// Expenses
export const getExpenses = async () => {
  const { data, error } = await supabase
    .from('expenses')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export const createExpense = async (expenseData) => {
  const { data, error } = await supabase
    .from('expenses')
    .insert([{ ...expenseData, created_at: new Date() }])
    .select()
    .single()
  if (error) throw error
  return data
}

// Gallery
export const getGallery = async () => {
  const { data, error } = await supabase
    .from('gallery')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export const addToGallery = async (galleryData) => {
  const { data, error } = await supabase
    .from('gallery')
    .insert([{ ...galleryData, created_at: new Date() }])
    .select()
    .single()
  if (error) throw error
  return data
}

// Settings
export const getSettings = async () => {
  const { data, error } = await supabase
    .from('shop_settings')
    .select('*')
    .maybeSingle()
  if (error) throw error
  return data
}

export const updateSettings = async (settingsData) => {
  const { data, error } = await supabase
    .from('shop_settings')
    .update({ ...settingsData, updated_at: new Date() })
    .eq('id', settingsData.id || 1)
    .select()
    .single()
  if (error) throw error
  return data
}

// ============================================
// Customer Requests Functions
// ============================================

// Create a new customer request (image/comment/feedback/inquiry)
export const createCustomerRequest = async (requestData) => {
  const { data, error } = await supabase
    .from('customer_requests')
    .insert([{ 
      ...requestData, 
      created_at: new Date().toISOString(),
      status: 'pending'
    }])
    .select()
    .single()
  if (error) throw error
  return data
}

// Get all requests for a specific customer (for customer portal)
export const getCustomerRequests = async (customerId) => {
  const { data, error } = await supabase
    .from('customer_requests')
    .select('*')
    .eq('customer_id', customerId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

// Get all requests (for tailor/admin view)
export const getAllRequests = async () => {
  const { data, error } = await supabase
    .from('customer_requests')
    .select('*, customers(name, phone)')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

// Update request status and add admin response
export const updateRequestStatus = async (id, status, adminResponse = null) => {
  const updateData = { 
    status, 
    updated_at: new Date().toISOString() 
  }
  if (adminResponse) updateData.admin_response = adminResponse
  
  const { data, error } = await supabase
    .from('customer_requests')
    .update(updateData)
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

// ============================================
// Shop Status Functions
// ============================================

// Get shop status
export const getShopStatus = async () => {
  const { data, error } = await supabase
    .from('shop_settings')
    .select('shop_status, shop_message, next_open_time, phone, shop_name')
    .maybeSingle()
  if (error) throw error
  return data
}

// Update shop status (for tailor)
export const updateShopStatus = async (status, message, nextOpenTime) => {
  const { data, error } = await supabase
    .from('shop_settings')
    .update({ 
      shop_status: status, 
      shop_message: message, 
      next_open_time: nextOpenTime,
      updated_at: new Date().toISOString()
    })
    .eq('id', 1)
    .select()
    .single()
  if (error) throw error
  return data
}

// ============================================
// Notification Functions
// ============================================

// Send notification to customer
export const sendOrderNotification = async (orderId, customerId, notificationType, message) => {
  const { data, error } = await supabase
    .from('order_notifications')
    .insert([{
      order_id: orderId,
      customer_id: customerId,
      notification_type: notificationType,
      message: message,
      sent_at: new Date().toISOString(),
      is_read: false
    }])
    .select()
    .single()
  
  if (error) throw error
  return data
}

// Get customer notifications
export const getCustomerNotifications = async (customerId) => {
  const { data, error } = await supabase
    .from('order_notifications')
    .select('*')
    .eq('customer_id', customerId)
    .order('sent_at', { ascending: false })
    .limit(20)
  if (error) throw error
  return data
}

// Mark notification as read
export const markNotificationRead = async (id) => {
  const { data, error } = await supabase
    .from('order_notifications')
    .update({ is_read: true })
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

// Auto-send notification when order status changes
export const updateOrderWithNotification = async (id, orderData) => {
  // Get current order first
  const { data: currentOrder } = await supabase
    .from('orders')
    .select('status, customer_id, customer_name, garment_type, total_amount')
    .eq('id', id)
    .single()
  
  // Update order
  const { data, error } = await supabase
    .from('orders')
    .update({ ...orderData, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single()
  
  if (error) throw error
  
  // Auto-send notification on specific status changes
  if (currentOrder && orderData.status !== currentOrder.status) {
    let notificationMessage = ''
    let notificationType = 'status_change'
    
    switch (orderData.status) {
      case 'Ready':
        notificationMessage = `✅ Your ${orderData.garment_type || currentOrder.garment_type} order is READY! Please visit the shop to collect it.`
        notificationType = 'order_ready'
        break
      case 'Delivered':
        notificationMessage = `🎉 Your ${orderData.garment_type || currentOrder.garment_type} order has been DELIVERED. Thank you for choosing us!`
        notificationType = 'delivery'
        break
      case 'Dispatched':
        notificationMessage = `📦 Your order has been DISPATCHED via ${orderData.courier_company}. Tracking: ${orderData.courier_tracking_number}`
        notificationType = 'dispatch'
        break
      default:
        notificationMessage = `📋 Your order status has been updated to: ${orderData.status}`
        notificationType = 'status_change'
    }
    
    await sendOrderNotification(id, currentOrder.customer_id, notificationType, notificationMessage)
  }
  
  return data
}

export default {
  supabase,
  getCustomers, getCustomerById, createCustomer, updateCustomer, deleteCustomer,
  getOrders, getOrdersByCustomer, createOrder, updateOrder, updateOrderWithNotification,
  getMeasurements, createMeasurement, updateMeasurement, deleteMeasurement,
  getPayments, createPayment,
  getExpenses, createExpense,
  getGallery, addToGallery,
  getSettings, updateSettings,
  getShopStatus, updateShopStatus,
  createCustomerRequest, getCustomerRequests, getAllRequests, updateRequestStatus,
  sendOrderNotification, getCustomerNotifications, markNotificationRead
}