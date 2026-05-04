const pool = require('../../../config/db');

const firstImageSql = `(SELECT pi.image_url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.sort_order, pi.id LIMIT 1)`;

const normalizeOrders = (orders = []) => {
    return orders.map((order) => {
        let parsedItems = order.items;

        if (typeof parsedItems === 'string') {
            try {
                parsedItems = JSON.parse(parsedItems);
            } catch {
                parsedItems = [];
            }
        }

        return {
            ...order,
            items: Array.isArray(parsedItems) ? parsedItems : []
        };
    });
};

const OrderQueries = {
    createOrder: async (userId, totalAmount, items) => {
        const connection = await pool.getConnection();
        await connection.beginTransaction();
        try {
            const [orderResult] = await connection.execute(
                'INSERT INTO orders (user_id, total_amount) VALUES (?, ?)',
                [userId, totalAmount]
            );
            const orderId = orderResult.insertId;

            for (const item of items) {
                await connection.execute(
                    'INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)',
                    [orderId, item.product_id, item.quantity, item.price]
                );
            }

            await connection.execute(
                'INSERT INTO order_history (user_id, order_id, action, details) VALUES (?, ?, ?, ?)',
                [userId, orderId, 'purchased', `Ordered ${items.length} items for Rs.${totalAmount}`]
            );

            await connection.commit();
            return orderId;
        } catch (err) {
            if (connection) await connection.rollback();
            throw err;
        } finally {
            if (connection) connection.release();
        }
    },

    getUserOrders: async (userId) => {
        const [orders] = await pool.execute(`
            SELECT o.*, 
                JSON_ARRAYAGG(
                    JSON_OBJECT(
                        'id', oi.id,
                        'product_id', oi.product_id,
                        'quantity', oi.quantity,
                        'price', oi.price,
                        'product_name', p.name,
                        'image_url', ${firstImageSql}
                    )
                ) as items
            FROM orders o
            JOIN order_items oi ON o.id = oi.order_id
            JOIN products p ON oi.product_id = p.id
            WHERE o.user_id = ?
            GROUP BY o.id
            ORDER BY o.created_at DESC
        `, [userId]);

        return normalizeOrders(orders);
    },

    getAllOrders: async () => {
        const [orders] = await pool.query(`
            SELECT o.*, u.full_name as customer_name, u.email as customer_email,
                JSON_ARRAYAGG(
                    JSON_OBJECT(
                        'id', oi.id,
                        'product_id', oi.product_id,
                        'quantity', oi.quantity,
                        'price', oi.price,
                        'product_name', p.name,
                        'image_url', ${firstImageSql}
                    )
                ) as items
            FROM orders o
            JOIN users u ON o.user_id = u.id
            JOIN order_items oi ON o.id = oi.order_id
            JOIN products p ON oi.product_id = p.id
            GROUP BY o.id, u.full_name, u.email
            ORDER BY o.created_at DESC
        `);

        return normalizeOrders(orders);
    },

    getOrderById: async (orderId, userId, userRole) => {
        const params = [orderId];
        let whereClause = 'WHERE o.id = ?';

        if (userRole !== 'admin') {
            whereClause += ' AND o.user_id = ?';
            params.push(userId);
        }

        const [orders] = await pool.execute(`
            SELECT o.id, o.user_id, o.status, o.total_amount, o.created_at,
                   u.full_name as customer_name, u.email as customer_email,
                   JSON_ARRAYAGG(
                        JSON_OBJECT(
                            'id', oi.id,
                            'product_id', oi.product_id,
                            'quantity', oi.quantity,
                            'price', oi.price,
                            'product_name', p.name,
                            'image_url', ${firstImageSql}
                        )
                   ) as items
            FROM orders o
            JOIN users u ON u.id = o.user_id
            JOIN order_items oi ON o.id = oi.order_id
            JOIN products p ON p.id = oi.product_id
            ${whereClause}
            GROUP BY o.id, o.user_id, o.status, o.total_amount, o.created_at, u.full_name, u.email
            LIMIT 1
        `, params);

        const normalized = normalizeOrders(orders);
        return normalized[0] || null;
    }
};

module.exports = OrderQueries;
