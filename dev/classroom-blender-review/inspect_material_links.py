import bpy
for name in ['MAT_FLOOR_PORCELAIN','MAT_WALL_WHITE','MAT_WALL_SOFTGREY','MAT_WALL_WARM','MAT_BOARD_SCREEN']:
 m=bpy.data.materials[name]
 print('MATERIAL',name)
 for n in m.node_tree.nodes: print(' NODE',n.name,n.type)
 for l in m.node_tree.links: print(' LINK',l.from_node.name,l.from_socket.name,'->',l.to_node.name,l.to_socket.name)
