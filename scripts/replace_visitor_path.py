"""Replace VisitorPath.glb board meshes with collision-checked stone pavers.

Run with Blender 3.6+ / 4.x:
  blender --background --python scripts/replace_visitor_path.py -- \
    --input public/models/VisitorPath.glb \
    --collision-glb path/to/full_site_collision.glb \
    --output public/models/VisitorPath_Stone.glb
"""

from __future__ import annotations

import argparse
import math
import random
import re
import sys
from pathlib import Path

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree


PROJECT_ROOT = Path(__file__).resolve().parents[1]
DEFAULT_INPUT = PROJECT_ROOT / "public" / "models" / "VisitorPath.glb"
DEFAULT_OUTPUT = PROJECT_ROOT / "public" / "models" / "VisitorPath_Stone.glb"
PATH_NAME = re.compile(r"^Papan_(?:Utama|Cabang)_\d+", re.IGNORECASE)
GROUND_NAME = re.compile(r"(?:^|_)(?:tanah|ground|terrain|floor|lantai)(?:_|$)", re.IGNORECASE)
GENERATED_COLLECTION = "Jalan_Batu_Visitor"
GROUND_Y = 0.02
CLEARANCE = 0.12
BASE_COLOR_SRGB = (0x55 / 255.0, 0x52 / 255.0, 0x4E / 255.0)


def parse_arguments() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", type=Path, default=DEFAULT_INPUT)
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT)
    parser.add_argument(
        "--collision-glb",
        type=Path,
        help="Optional GLB imported temporarily for obstacle checks; it is not included in the export.",
    )
    known_args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    return parser.parse_args(known_args)


def srgb_to_linear(value: float) -> float:
    return value / 12.92 if value <= 0.04045 else ((value + 0.055) / 1.055) ** 2.4


def remove_old_path() -> int:
    old_objects = [obj for obj in bpy.data.objects if obj.type == "MESH" and PATH_NAME.match(obj.name)]
    old_collection = bpy.data.collections.get(GENERATED_COLLECTION)
    if old_collection:
        old_objects.extend(obj for obj in old_collection.objects if obj not in old_objects)
    old_meshes = {obj.data for obj in old_objects if obj.type == "MESH" and obj.data}
    old_materials = {
        material
        for obj in old_objects
        for material in (obj.data.materials if obj.type == "MESH" else [])
        if material is not None
    }
    for obj in old_objects:
        bpy.data.objects.remove(obj, do_unlink=True)

    if old_collection:
        bpy.data.collections.remove(old_collection)

    for mesh in old_meshes:
        if mesh.users == 0:
            bpy.data.meshes.remove(mesh)
    for material in old_materials:
        if material.users == 0:
            bpy.data.materials.remove(material)
    return len(old_objects)


def evaluated_world_bvh(obj: bpy.types.Object, depsgraph) -> tuple[BVHTree, list[Vector], tuple[Vector, Vector]] | None:
    evaluated = obj.evaluated_get(depsgraph)
    mesh = evaluated.to_mesh(preserve_all_data_layers=True, depsgraph=depsgraph)
    try:
        vertices = [evaluated.matrix_world @ vertex.co for vertex in mesh.vertices]
        polygons = [list(poly.vertices) for poly in mesh.polygons if len(poly.vertices) >= 3]
        if not vertices or not polygons:
            return None
        tree = BVHTree.FromPolygons(vertices, polygons, all_triangles=False, epsilon=0.0)
        minimum = Vector((min(v.x for v in vertices), min(v.y for v in vertices), min(v.z for v in vertices)))
        maximum = Vector((max(v.x for v in vertices), max(v.y for v in vertices), max(v.z for v in vertices)))
        return tree, vertices, (minimum, maximum)
    finally:
        evaluated.to_mesh_clear()


def collect_obstacles() -> list[dict]:
    depsgraph = bpy.context.evaluated_depsgraph_get()
    obstacles = []
    for obj in bpy.context.scene.objects:
        if obj.type != "MESH" or not obj.visible_get():
            continue
        if PATH_NAME.match(obj.name) or obj.name == GENERATED_COLLECTION or GROUND_NAME.search(obj.name):
            continue
        cached = evaluated_world_bvh(obj, depsgraph)
        if cached is None:
            continue
        tree, vertices, bounds = cached
        obstacles.append({"name": obj.name, "tree": tree, "vertices": vertices, "bounds": bounds})
    return obstacles


def bounds_intersect(a_min: Vector, a_max: Vector, b_min: Vector, b_max: Vector) -> bool:
    return (
        a_min.x <= b_max.x and a_max.x >= b_min.x
        and a_min.y <= b_max.y and a_max.y >= b_min.y
        and a_min.z <= b_max.z and a_max.z >= b_min.z
    )


def path_endpoint(start: Vector, direction: Vector, nominal_length: float, stone_half_length: float, obstacles: list[dict]) -> Vector:
    nearest_distance = nominal_length
    ray_direction = direction.normalized()
    for obstacle in obstacles:
        hit = obstacle["tree"].ray_cast(start, ray_direction, nominal_length)
        if hit[0] is None or hit[3] <= 0.08:
            continue
        nearest_distance = min(nearest_distance, hit[3])
    safe_length = max(0.0, min(nominal_length, nearest_distance - CLEARANCE - stone_half_length))
    return start + ray_direction * safe_length


def candidate_bounds(
    x: float,
    y: float,
    z: float,
    width: float,
    depth: float,
    height: float,
    yaw: float,
    margin: float = CLEARANCE,
) -> tuple[Vector, Vector]:
    cos_y = abs(math.cos(yaw))
    sin_y = abs(math.sin(yaw))
    half_x = cos_y * width * 0.5 + sin_y * depth * 0.5 + margin
    half_z = sin_y * width * 0.5 + cos_y * depth * 0.5 + margin
    return (
        Vector((x - half_x, y - margin, z - half_z)),
        Vector((x + half_x, y + height + margin, z + half_z)),
    )


def candidate_bvh(x: float, y: float, z: float, width: float, depth: float, height: float, yaw: float) -> BVHTree:
    bounds_min, bounds_max = candidate_bounds(x, y, z, width, depth, height, yaw)
    corners = [
        Vector((bounds_min.x, bounds_min.y, bounds_min.z)),
        Vector((bounds_max.x, bounds_min.y, bounds_min.z)),
        Vector((bounds_max.x, bounds_min.y, bounds_max.z)),
        Vector((bounds_min.x, bounds_min.y, bounds_max.z)),
        Vector((bounds_min.x, bounds_max.y, bounds_min.z)),
        Vector((bounds_max.x, bounds_max.y, bounds_min.z)),
        Vector((bounds_max.x, bounds_max.y, bounds_max.z)),
        Vector((bounds_min.x, bounds_max.y, bounds_max.z)),
    ]
    faces = [
        (0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1),
        (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0),
    ]
    return BVHTree.FromPolygons(corners, faces, all_triangles=False, epsilon=0.0)


def placement_is_clear(
    x: float,
    z: float,
    width: float,
    depth: float,
    height: float,
    yaw: float,
    obstacles: list[dict],
    occupied: list[tuple[Vector, Vector]],
) -> bool:
    stone_min, stone_max = candidate_bounds(x, GROUND_Y, z, width, depth, height, yaw)
    stone_tree = candidate_bvh(x, GROUND_Y, z, width, depth, height, yaw)
    for obstacle in obstacles:
        obstacle_min, obstacle_max = obstacle["bounds"]
        if not bounds_intersect(stone_min, stone_max, obstacle_min, obstacle_max):
            continue
        # The expanded AABB is the conservative safety test; BVH overlap checks
        # the actual obstacle surface and catches a mesh entering the stone volume.
        if obstacle["tree"].overlap(stone_tree):
            return False
        # Keep the margin conservative even when a broad AABB encloses a hollow
        # or concave obstacle region that produces no triangle-surface overlap.
        return False
    for other_min, other_max in occupied:
        if bounds_intersect(stone_min, stone_max, other_min, other_max):
            return False
    return True


def create_material() -> bpy.types.Material:
    material = bpy.data.materials.new("Batu_Setapak_Visitor")
    material.diffuse_color = (*BASE_COLOR_SRGB, 1.0)
    material.use_nodes = True
    material.node_tree.nodes.clear()
    nodes = material.node_tree.nodes
    links = material.node_tree.links
    output = nodes.new("ShaderNodeOutputMaterial")
    shader = nodes.new("ShaderNodeBsdfPrincipled")
    shader.inputs["Base Color"].default_value = tuple(srgb_to_linear(c) for c in BASE_COLOR_SRGB) + (1.0,)
    shader.inputs["Roughness"].default_value = 0.85
    shader.inputs["Metallic"].default_value = 0.05
    vertex_color = nodes.new("ShaderNodeVertexColor")
    vertex_color.layer_name = "Col"
    multiply = nodes.new("ShaderNodeMixRGB")
    multiply.blend_type = "MULTIPLY"
    multiply.inputs["Fac"].default_value = 1.0
    multiply.inputs["Color1"].default_value = tuple(srgb_to_linear(c) for c in BASE_COLOR_SRGB) + (1.0,)
    links.new(vertex_color.outputs["Color"], multiply.inputs["Color2"])
    links.new(multiply.outputs["Color"], shader.inputs["Base Color"])
    links.new(shader.outputs["BSDF"], output.inputs["Surface"])
    return material


def make_stone_mesh(name: str, width: float, depth: float, height: float, rng: random.Random, material: bpy.types.Material) -> bpy.types.Object:
    sides = 8
    radii = [rng.uniform(0.88, 1.12) for _ in range(sides)]
    vertices = []
    for ring, inset, y in ((0, 1.0, 0.0), (1, 0.87, height)):
        for index in range(sides):
            angle = index * math.tau / sides
            radius = radii[index] * inset
            vertices.append((math.cos(angle) * width * 0.5 * radius, y, math.sin(angle) * depth * 0.5 * radius))
    top_center = len(vertices)
    vertices.append((0.0, height, 0.0))
    faces = []
    for index in range(sides):
        nxt = (index + 1) % sides
        faces.append((index, nxt, sides + nxt, sides + index))
        faces.append((sides + index, sides + nxt, top_center))

    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.materials.append(material)
    mesh.update()
    color_attribute = mesh.color_attributes.new(name="Col", type="FLOAT_COLOR", domain="POINT")
    shade = rng.uniform(0.92, 1.08)
    for color in color_attribute.data:
        color.color = (shade, shade, shade, 1.0)
    obj = bpy.data.objects.new(name, mesh)
    return obj


def add_stone(
    collection: bpy.types.Collection,
    obstacles: list[dict],
    occupied: list[tuple[Vector, Vector]],
    material: bpy.types.Material,
    rng: random.Random,
    x: float,
    z: float,
    width: float,
    depth: float,
    yaw: float,
    index: int,
) -> bool:
    height = rng.uniform(0.055, 0.10)
    if not placement_is_clear(x, z, width, depth, height, yaw, obstacles, occupied):
        return False
    obj = make_stone_mesh(f"{GENERATED_COLLECTION}_{index:03d}", width, depth, height, rng, material)
    obj.location = (x, GROUND_Y, z)
    obj.rotation_euler[1] = yaw
    obj.color = (0.92, 0.92, 0.92, 1.0)
    collection.objects.link(obj)
    bounds = candidate_bounds(x, GROUND_Y, z, width, depth, height, yaw, margin=0.0)
    occupied.append(bounds)
    return True


def create_path_collection() -> bpy.types.Collection:
    collection = bpy.data.collections.new(GENERATED_COLLECTION)
    bpy.context.scene.collection.children.link(collection)
    return collection


def join_path_stones(collection: bpy.types.Collection) -> None:
    stones = [obj for obj in collection.objects if obj.type == "MESH"]
    if len(stones) <= 1:
        if stones:
            stones[0].name = GENERATED_COLLECTION
        return
    bpy.ops.object.select_all(action="DESELECT")
    for stone in stones:
        stone.select_set(True)
    bpy.context.view_layer.objects.active = stones[0]
    bpy.ops.object.join()
    bpy.context.view_layer.objects.active.name = GENERATED_COLLECTION


def remove_temporary_collision_scene(objects: list[bpy.types.Object]) -> None:
    meshes = {obj.data for obj in objects if obj.type == "MESH" and obj.data}
    materials = {
        material
        for obj in objects
        if obj.type == "MESH"
        for material in obj.data.materials
        if material is not None
    }
    for obj in objects:
        if obj.name in bpy.data.objects:
            bpy.data.objects.remove(obj, do_unlink=True)
    for mesh in meshes:
        if mesh.users == 0:
            bpy.data.meshes.remove(mesh)
    for material in materials:
        if material.users == 0:
            bpy.data.materials.remove(material)


def generate_path(obstacles: list[dict]) -> tuple[int, float, float]:
    rng = random.Random(0x5EED)
    material = create_material()
    collection = create_path_collection()
    occupied: list[tuple[Vector, Vector]] = []
    index = 0
    main_start = Vector((0.0, GROUND_Y + 0.2, 5.1))
    main_end = path_endpoint(main_start, Vector((0.0, 0.0, -1.0)), 10.9, 0.32, obstacles)
    branch_start = Vector((-1.25, GROUND_Y + 0.2, -4.35))
    branch_end = path_endpoint(branch_start, Vector((-1.0, 0.0, 0.0)), 8.55, 0.34, obstacles)

    main_length = max(0.0, main_start.z - main_end.z)
    distance = 0.22
    while distance <= main_length - 0.24:
        z = 5.1 - distance + rng.uniform(-0.0225, 0.0225)
        three_stones = int(distance / 0.96) % 4 == 2
        columns = [-0.55, 0.0, 0.55] if three_stones else [-0.405, 0.405]
        for column_x in columns:
            index += 1
            success = add_stone(
                collection, obstacles, occupied, material, rng,
                column_x + rng.uniform(-0.0225, 0.0225), z,
                0.47 if three_stones else 0.68,
                rng.uniform(0.39, 0.46), rng.uniform(-0.06, 0.06), index,
            )
            if not success:
                index -= 1
        distance += 0.48

    branch_length = max(0.0, -1.25 - branch_end.x)
    distance = 0.34
    while distance <= branch_length - 0.30:
        x = -1.25 - distance + rng.uniform(-0.0225, 0.0225)
        z_rows = [-4.68, -4.35, -4.02] if int(distance / 1.0) % 4 == 1 else [-4.63, -4.07]
        for row_z in z_rows:
            index += 1
            success = add_stone(
                collection, obstacles, occupied, material, rng,
                x, row_z + rng.uniform(-0.0175, 0.0175),
                rng.uniform(0.43, 0.48), 0.31 if len(z_rows) == 3 else 0.46,
                rng.uniform(-0.07, 0.07), index,
            )
            if not success:
                index -= 1
        distance += 0.50

    placed_count = len(occupied)
    join_path_stones(collection)
    return placed_count, main_end.z, branch_end.x


def main() -> None:
    args = parse_arguments()
    input_path = args.input.expanduser().resolve()
    output_path = args.output.expanduser().resolve()
    if not input_path.is_file():
        raise FileNotFoundError(f"Input GLB not found: {input_path}")
    output_path.parent.mkdir(parents=True, exist_ok=True)

    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(input_path))
    removed_count = remove_old_path()
    temporary_collision_objects = []
    if args.collision_glb:
        collision_path = args.collision_glb.expanduser().resolve()
        if not collision_path.is_file():
            raise FileNotFoundError(f"Collision GLB not found: {collision_path}")
        existing_objects = set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=str(collision_path))
        temporary_collision_objects = [obj for obj in bpy.data.objects if obj not in existing_objects]
    obstacles = collect_obstacles()
    placed_count, main_end_z, branch_end_x = generate_path(obstacles)
    remove_temporary_collision_scene(temporary_collision_objects)

    bpy.ops.object.select_all(action="DESELECT")
    bpy.ops.export_scene.gltf(
        filepath=str(output_path),
        export_format="GLB",
        use_selection=False,
        export_apply=True,
    )
    print(
        "Visitor path exported: "
        f"removed {removed_count} board meshes, placed {placed_count} stones, "
        f"main end Z={main_end_z:.3f}, branch end X={branch_end_x:.3f}, "
        f"obstacles checked={len(obstacles)} -> {output_path}"
    )


if __name__ == "__main__":
    main()
